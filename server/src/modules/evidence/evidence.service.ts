import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";

export async function listPacks(userId: string) {
  return prisma.evidencePack.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: { document: { select: { id: true, title: true } } },
  });
}

export async function getPack(userId: string, id: string) {
  const pack = await prisma.evidencePack.findFirst({
    where: { id, userId },
    include: { document: { select: { id: true, title: true } } },
  });
  if (!pack) throw new AppError("Evidence pack not found", 404);
  return pack;
}

export async function createPack(
  userId: string,
  input: { documentId: string; title?: string; messageIds?: string[] },
) {
  const doc = await prisma.document.findFirst({
    where: { id: input.documentId, userId },
    select: {
      id: true,
      title: true,
      summary: true,
      structuredInsights: true,
      glossary: true,
      sensitivityReport: true,
    },
  });
  if (!doc) throw new AppError("Document not found", 404);

  const messages = await prisma.chatMessage.findMany({
    where: {
      documentId: doc.id,
      role: "assistant",
      ...(input.messageIds?.length ? { id: { in: input.messageIds } } : {}),
    },
    orderBy: { createdAt: "asc" },
    take: 40,
  });

  const payload = {
    generatedAt: new Date().toISOString(),
    document: {
      id: doc.id,
      title: doc.title,
      summary: doc.summary,
      structuredInsights: doc.structuredInsights,
      glossary: doc.glossary,
      sensitivityReport: doc.sensitivityReport,
    },
    answers: messages.map((m) => ({
      id: m.id,
      content: m.content,
      citations: m.citations,
      confidenceScore: m.confidenceScore,
      grounded: m.grounded,
      retrievalMeta: m.retrievalMeta,
      strictMode: m.strictMode,
      createdAt: m.createdAt,
    })),
  };

  return prisma.evidencePack.create({
    data: {
      userId,
      documentId: doc.id,
      title: input.title || `Evidence pack — ${doc.title}`,
      payload,
    },
    include: { document: { select: { id: true, title: true } } },
  });
}

export async function deletePack(userId: string, id: string) {
  const pack = await prisma.evidencePack.findFirst({ where: { id, userId } });
  if (!pack) throw new AppError("Evidence pack not found", 404);
  await prisma.evidencePack.delete({ where: { id } });
}
