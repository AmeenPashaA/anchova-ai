import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "../../config/prisma.js";
import { uploadAbsolutePath } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { extractPdfText } from "../../services/pdf.service.js";
import { splitText } from "../../services/chunking.service.js";
import { embedTexts } from "../../services/embedding.service.js";
import { storeChunkEmbeddings } from "../../services/vector.service.js";

async function assertOwnedDocument(documentId: string, userId: string) {
  const doc = await prisma.document.findFirst({ where: { id: documentId, userId } });
  if (!doc) {
    throw new AppError("Document not found", 404);
  }
  return doc;
}

export async function listDocuments(userId: string) {
  return prisma.document.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      originalName: true,
      fileSize: true,
      pageCount: true,
      status: true,
      errorMessage: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { chunks: true, messages: true } },
    },
  });
}

export async function getDocument(userId: string, documentId: string) {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, userId },
    select: {
      id: true,
      title: true,
      originalName: true,
      fileSize: true,
      pageCount: true,
      status: true,
      errorMessage: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { chunks: true, messages: true } },
    },
  });
  if (!doc) throw new AppError("Document not found", 404);
  return doc;
}

export async function createDocument(input: {
  userId: string;
  originalName: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}) {
  const title = input.originalName.replace(/\.pdf$/i, "");
  const doc = await prisma.document.create({
    data: {
      userId: input.userId,
      title,
      originalName: input.originalName,
      fileName: input.fileName,
      fileSize: input.fileSize,
      mimeType: input.mimeType,
      status: "PROCESSING",
    },
  });

  // Fire-and-forget indexing; status flips to READY/FAILED
  void processDocument(doc.id).catch((err) => {
    console.error(`Failed processing document ${doc.id}`, err);
  });

  return doc;
}

export async function processDocument(documentId: string) {
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) return;

  const filePath = path.join(uploadAbsolutePath, doc.fileName);

  try {
    const { text, pageCount } = await extractPdfText(filePath);
    if (!text.trim()) {
      throw new Error("No extractable text found in PDF (it may be scanned/image-only).");
    }

    const pieces = splitText(text);
    if (pieces.length === 0) {
      throw new Error("Document produced zero chunks after cleaning.");
    }

    await prisma.documentChunk.deleteMany({ where: { documentId } });

    const created = await prisma.$transaction(
      pieces.map((piece) =>
        prisma.documentChunk.create({
          data: {
            documentId,
            content: piece.content,
            chunkIndex: piece.chunkIndex,
            pageNumber: piece.pageNumber,
            tokenCount: Math.ceil(piece.content.length / 4),
          },
        }),
      ),
    );

    const embeddings = await embedTexts(created.map((c) => c.content));
    await storeChunkEmbeddings(
      created.map((chunk, i) => ({
        id: chunk.id,
        embedding: embeddings[i],
      })),
    );

    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: "READY",
        pageCount,
        errorMessage: null,
      },
    });
  } catch (error) {
    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: "FAILED",
        errorMessage: error instanceof Error ? error.message : "Processing failed",
      },
    });
  }
}

export async function deleteDocument(userId: string, documentId: string) {
  const doc = await assertOwnedDocument(documentId, userId);
  const filePath = path.join(uploadAbsolutePath, doc.fileName);

  await prisma.document.delete({ where: { id: documentId } });

  try {
    await fs.unlink(filePath);
  } catch {
    // File may already be missing; DB row is the source of truth.
  }
}
