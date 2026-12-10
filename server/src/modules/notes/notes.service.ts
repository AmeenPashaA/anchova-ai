import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";

async function assertOwned(documentId: string, userId: string) {
  const doc = await prisma.document.findFirst({ where: { id: documentId, userId } });
  if (!doc) throw new AppError("Document not found", 404);
  return doc;
}

export async function listNotes(userId: string, documentId: string) {
  await assertOwned(documentId, userId);
  return prisma.documentNote.findMany({
    where: { documentId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createNote(userId: string, documentId: string, content: string) {
  await assertOwned(documentId, userId);
  return prisma.documentNote.create({
    data: { documentId, content },
  });
}

export async function deleteNote(userId: string, documentId: string, noteId: string) {
  await assertOwned(documentId, userId);
  const note = await prisma.documentNote.findFirst({ where: { id: noteId, documentId } });
  if (!note) throw new AppError("Note not found", 404);
  await prisma.documentNote.delete({ where: { id: noteId } });
}
