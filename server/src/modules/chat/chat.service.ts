import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { answerQuestion } from "../../services/rag.service.js";

async function getOwnedDocument(documentId: string, userId: string) {
  const doc = await prisma.document.findFirst({ where: { id: documentId, userId } });
  if (!doc) throw new AppError("Document not found", 404);
  return doc;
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
    console.error("getChatHistory failed", err);
    throw new AppError("Unable to load chat history", 500);
  }
}

export async function askQuestion(userId: string, documentId: string, question: string) {
  try {
    const doc = await getOwnedDocument(documentId, userId);

    if (doc.status === "PROCESSING") {
      throw new AppError("Document is still being indexed. Try again shortly.", 409);
    }
    if (doc.status === "FAILED") {
      throw new AppError(doc.errorMessage || "Document processing failed", 422);
    }

    const userMessage = await prisma.chatMessage.create({
      data: {
        documentId,
        role: "user",
        content: question,
      },
    });

    let answer: string;
    let citations: unknown;

    try {
      const result = await answerQuestion(documentId, question);
      answer = result.answer;
      citations = result.citations;
    } catch (ragErr) {
      console.error("RAG failed", ragErr);
      // Keep the user message; surface a clear assistant failure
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
        content: answer,
        citations: citations as object,
      },
    });

    return { userMessage, assistantMessage };
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("askQuestion failed", err);
    throw new AppError("Unable to process your question", 500);
  }
}
