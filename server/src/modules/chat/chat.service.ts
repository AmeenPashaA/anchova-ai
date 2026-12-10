import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { answerQuestion } from "../../services/rag.service.js";

async function getOwnedDocument(documentId: string, userId: string) {
  const doc = await prisma.document.findFirst({ where: { id: documentId, userId } });
  if (!doc) throw new AppError("Document not found", 404);
  return doc;
}

export async function getChatHistory(userId: string, documentId: string) {
  await getOwnedDocument(documentId, userId);
  return prisma.chatMessage.findMany({
    where: { documentId },
    orderBy: { createdAt: "asc" },
  });
}

export async function askQuestion(userId: string, documentId: string, question: string) {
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

  const { answer, citations } = await answerQuestion(documentId, question);

  const assistantMessage = await prisma.chatMessage.create({
    data: {
      documentId,
      role: "assistant",
      content: answer,
      citations,
    },
  });

  return { userMessage, assistantMessage };
}
