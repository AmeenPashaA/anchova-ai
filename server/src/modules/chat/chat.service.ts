import type { Response } from "express";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { answerQuestion, streamAnswerQuestion } from "../../services/rag.service.js";
import { logActivity } from "../../services/activity.service.js";
import { logger } from "../../utils/logger.js";
import { assertAndConsume, refundCredits, withCredits } from "../billing/credits.service.js";

async function getOwnedDocument(documentId: string, userId: string) {
  const doc = await prisma.document.findFirst({ where: { id: documentId, userId } });
  if (!doc) throw new AppError("Document not found", 404);
  return doc;
}

function assertReady(doc: { status: string; errorMessage: string | null }) {
  if (doc.status === "PROCESSING") {
    throw new AppError("Document is still being indexed. Try again shortly.", 409);
  }
  if (doc.status === "FAILED") {
    throw new AppError(doc.errorMessage || "Document processing failed", 422);
  }
}

export async function getChatHistory(userId: string, documentId: string) {
  try {
    await getOwnedDocument(documentId, userId);
    return await prisma.chatMessage.findMany({
      where: { documentId },
      orderBy: { createdAt: "asc" },
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("getChatHistory failed", err);
    throw new AppError("Unable to load chat history", 500);
  }
}

export async function askQuestion(
  userId: string,
  documentId: string,
  question: string,
  strictMode = env.RAG_STRICT_DEFAULT,
) {
  try {
    const doc = await getOwnedDocument(documentId, userId);
    assertReady(doc);

    const { result } = await withCredits(userId, "chat", { documentId }, async () => {
      const userMessage = await prisma.chatMessage.create({
        data: {
          documentId,
          role: "user",
          content: question,
          strictMode,
        },
      });

      let ragResult;
      try {
        ragResult = await answerQuestion(documentId, question, strictMode);
      } catch (ragErr) {
        logger.error("RAG failed", ragErr);
        await prisma.chatMessage.delete({ where: { id: userMessage.id } }).catch(() => undefined);
        throw new AppError(
          "Unable to generate an answer right now. Check your OpenRouter key and try again.",
          502,
        );
      }

      const assistantMessage = await prisma.chatMessage.create({
        data: {
          documentId,
          role: "assistant",
          content: ragResult.answer,
          citations: ragResult.citations as object[],
          confidenceScore: ragResult.confidenceScore,
          grounded: ragResult.grounded,
          retrievalMeta: ragResult.retrievalMeta as object,
          strictMode,
        },
      });

      await logActivity({
        userId,
        documentId,
        type: "chat_answer",
        summary: `Asked: ${question.slice(0, 80)}`,
      });

      return { userMessage, assistantMessage };
    });

    return result;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("askQuestion failed", err);
    throw new AppError("Unable to process your question", 500);
  }
}

export async function regenerateAnswer(
  userId: string,
  documentId: string,
  assistantMessageId: string,
  strictMode = env.RAG_STRICT_DEFAULT,
) {
  const doc = await getOwnedDocument(documentId, userId);
  assertReady(doc);

  const assistant = await prisma.chatMessage.findFirst({
    where: { id: assistantMessageId, documentId, role: "assistant" },
  });
  if (!assistant) throw new AppError("Assistant message not found", 404);

  const prior = await prisma.chatMessage.findMany({
    where: { documentId, createdAt: { lt: assistant.createdAt } },
    orderBy: { createdAt: "desc" },
    take: 1,
  });
  const userMsg = prior[0];
  if (!userMsg || userMsg.role !== "user") {
    throw new AppError("Could not find the original question to regenerate", 400);
  }

  const { result } = await withCredits(
    userId,
    "chat_regenerate",
    { documentId, messageId: assistantMessageId },
    async () => {
      const ragResult = await answerQuestion(documentId, userMsg.content, strictMode);
      const updated = await prisma.chatMessage.update({
        where: { id: assistantMessageId },
        data: {
          content: ragResult.answer,
          citations: ragResult.citations as object[],
          confidenceScore: ragResult.confidenceScore,
          grounded: ragResult.grounded,
          retrievalMeta: ragResult.retrievalMeta as object,
          strictMode,
          feedback: null,
        },
      });

      await logActivity({
        userId,
        documentId,
        type: "chat_regenerate",
        summary: `Regenerated answer for: ${userMsg.content.slice(0, 80)}`,
      });

      return updated;
    },
  );

  return result;
}

export async function askQuestionStream(
  userId: string,
  documentId: string,
  question: string,
  res: Response,
  strictMode = env.RAG_STRICT_DEFAULT,
) {
  const doc = await getOwnedDocument(documentId, userId);
  assertReady(doc);

  let consumed = false;
  try {
    await assertAndConsume(userId, "chat", { documentId, stream: true });
    consumed = true;
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 402) {
      res.status(402).json({
        success: false,
        message: err.message,
        code: "INSUFFICIENT_CREDITS",
        details: err.details,
      });
      return;
    }
    throw err;
  }

  const userMessage = await prisma.chatMessage.create({
    data: {
      documentId,
      role: "user",
      content: question,
      strictMode,
    },
  });

  const writeEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  writeEvent("meta", { userMessage, strictMode });

  try {
    const result = await streamAnswerQuestion(
      documentId,
      question,
      (token) => writeEvent("token", { token }),
      strictMode,
    );

    const assistantMessage = await prisma.chatMessage.create({
      data: {
        documentId,
        role: "assistant",
        content: result.answer,
        citations: result.citations as object[],
        confidenceScore: result.confidenceScore,
        grounded: result.grounded,
        retrievalMeta: result.retrievalMeta as object,
        strictMode,
      },
    });

    writeEvent("done", {
      assistantMessage,
      citations: result.citations,
      confidenceScore: result.confidenceScore,
      grounded: result.grounded,
      retrievalMeta: result.retrievalMeta,
    });
    res.end();
  } catch (err) {
    logger.error("askQuestionStream failed", err);
    if (consumed) {
      await refundCredits(userId, "chat", { documentId, stream: true }).catch(() => undefined);
    }
    await prisma.chatMessage.delete({ where: { id: userMessage.id } }).catch(() => undefined);
    writeEvent("error", {
      message: "Unable to generate an answer right now. Check your OpenRouter key and try again.",
    });
    res.end();
  }
}

export async function setMessageFeedback(
  userId: string,
  documentId: string,
  messageId: string,
  feedback: "helpful" | "not_helpful",
) {
  try {
    await getOwnedDocument(documentId, userId);

    const message = await prisma.chatMessage.findFirst({
      where: { id: messageId, documentId, role: "assistant" },
    });
    if (!message) {
      throw new AppError("Assistant message not found", 404);
    }

    return await prisma.chatMessage.update({
      where: { id: messageId },
      data: { feedback },
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("setMessageFeedback failed", err);
    throw new AppError("Unable to save feedback", 500);
  }
}
