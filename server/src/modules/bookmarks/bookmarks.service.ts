import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { logger } from "../../utils/logger.js";

export async function listBookmarks(userId: string) {
  return prisma.answerBookmark.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      document: { select: { id: true, title: true } },
      message: {
        select: {
          id: true,
          content: true,
          citations: true,
          confidenceScore: true,
          grounded: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function createBookmark(
  userId: string,
  input: { documentId: string; messageId: string; label?: string },
) {
  const doc = await prisma.document.findFirst({
    where: { id: input.documentId, userId },
  });
  if (!doc) throw new AppError("Document not found", 404);

  const message = await prisma.chatMessage.findFirst({
    where: { id: input.messageId, documentId: input.documentId, role: "assistant" },
  });
  if (!message) throw new AppError("Assistant message not found", 404);

  try {
    return await prisma.answerBookmark.create({
      data: {
        userId,
        documentId: input.documentId,
        messageId: input.messageId,
        label: input.label,
      },
      include: {
        document: { select: { id: true, title: true } },
        message: {
          select: {
            id: true,
            content: true,
            citations: true,
            confidenceScore: true,
            grounded: true,
            createdAt: true,
          },
        },
      },
    });
  } catch (err) {
    logger.error("createBookmark failed", err);
    throw new AppError("Unable to bookmark answer (maybe already saved)", 409);
  }
}

export async function deleteBookmark(userId: string, id: string) {
  const row = await prisma.answerBookmark.findFirst({ where: { id, userId } });
  if (!row) throw new AppError("Bookmark not found", 404);
  await prisma.answerBookmark.delete({ where: { id } });
}
