import { prisma } from "../../config/prisma.js";

export async function listActivity(userId: string) {
  return prisma.activityEvent.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { document: { select: { id: true, title: true } } },
  });
}

export async function listRecentQuestions(userId: string) {
  const messages = await prisma.chatMessage.findMany({
    where: {
      role: "user",
      document: { userId },
    },
    orderBy: { createdAt: "desc" },
    take: 40,
    select: {
      id: true,
      content: true,
      createdAt: true,
      documentId: true,
      document: { select: { id: true, title: true } },
    },
  });
  return messages;
}
