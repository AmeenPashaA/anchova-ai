import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { logActivity } from "../../services/activity.service.js";

export async function listCollections(userId: string) {
  return prisma.collection.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: {
      documents: {
        include: { document: { select: { id: true, title: true, status: true } } },
      },
      _count: { select: { documents: true } },
    },
  });
}

export async function createCollection(
  userId: string,
  input: { name: string; description?: string },
) {
  const collection = await prisma.collection.create({
    data: { userId, name: input.name, description: input.description },
    include: { documents: true, _count: { select: { documents: true } } },
  });
  await logActivity({
    userId,
    type: "collection_created",
    summary: `Created collection “${collection.name}”`,
  });
  return collection;
}

export async function updateCollection(
  userId: string,
  id: string,
  input: { name?: string; description?: string | null },
) {
  const row = await prisma.collection.findFirst({ where: { id, userId } });
  if (!row) throw new AppError("Collection not found", 404);

  return prisma.collection.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
    },
    include: {
      documents: {
        include: { document: { select: { id: true, title: true, status: true } } },
      },
      _count: { select: { documents: true } },
    },
  });
}

export async function deleteCollection(userId: string, id: string) {
  const row = await prisma.collection.findFirst({ where: { id, userId } });
  if (!row) throw new AppError("Collection not found", 404);
  await prisma.collection.delete({ where: { id } });
}

export async function addDocument(userId: string, collectionId: string, documentId: string) {
  const collection = await prisma.collection.findFirst({ where: { id: collectionId, userId } });
  if (!collection) throw new AppError("Collection not found", 404);
  const doc = await prisma.document.findFirst({ where: { id: documentId, userId } });
  if (!doc) throw new AppError("Document not found", 404);

  try {
    await prisma.collectionDocument.create({
      data: { collectionId, documentId },
    });
  } catch {
    throw new AppError("Document already in collection", 409);
  }

  await prisma.collection.update({
    where: { id: collectionId },
    data: { updatedAt: new Date() },
  });

  return listCollections(userId).then((rows) => rows.find((r) => r.id === collectionId));
}

export async function removeDocument(userId: string, collectionId: string, documentId: string) {
  const collection = await prisma.collection.findFirst({ where: { id: collectionId, userId } });
  if (!collection) throw new AppError("Collection not found", 404);
  await prisma.collectionDocument.deleteMany({ where: { collectionId, documentId } });
}
