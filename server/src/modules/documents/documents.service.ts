import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "../../config/prisma.js";
import { uploadAbsolutePath } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { extractPdfText } from "../../services/pdf.service.js";
import { splitText } from "../../services/chunking.service.js";
import { embedTexts } from "../../services/embedding.service.js";
import { storeChunkEmbeddings } from "../../services/vector.service.js";
import { generateDocumentInsights } from "../../services/insights.service.js";

const documentSelect = {
  id: true,
  title: true,
  originalName: true,
  fileSize: true,
  pageCount: true,
  status: true,
  errorMessage: true,
  summary: true,
  suggestedQuestions: true,
  structuredInsights: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { chunks: true, messages: true } },
} as const;

async function assertOwnedDocument(documentId: string, userId: string) {
  const doc = await prisma.document.findFirst({ where: { id: documentId, userId } });
  if (!doc) {
    throw new AppError("Document not found", 404);
  }
  return doc;
}

export async function listDocuments(userId: string) {
  try {
    return await prisma.document.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: documentSelect,
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("listDocuments failed", err);
    throw new AppError("Unable to load documents", 500);
  }
}

export async function getDocument(userId: string, documentId: string) {
  try {
    const doc = await prisma.document.findFirst({
      where: { id: documentId, userId },
      select: documentSelect,
    });
    if (!doc) throw new AppError("Document not found", 404);
    return doc;
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("getDocument failed", err);
    throw new AppError("Unable to load document", 500);
  }
}

export async function createDocument(input: {
  userId: string;
  originalName: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}) {
  try {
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

    void processDocument(doc.id).catch((err) => {
      console.error(`Failed processing document ${doc.id}`, err);
    });

    return doc;
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("createDocument failed", err);
    throw new AppError("Unable to save uploaded document", 500);
  }
}

export async function retryDocument(userId: string, documentId: string) {
  const doc = await assertOwnedDocument(documentId, userId);
  if (doc.status === "PROCESSING") {
    throw new AppError("Document is already being processed", 409);
  }

  await prisma.document.update({
    where: { id: documentId },
    data: {
      status: "PROCESSING",
      errorMessage: null,
      summary: null,
      suggestedQuestions: undefined,
      structuredInsights: undefined,
    },
  });

  void processDocument(documentId).catch((err) => {
    console.error(`Failed reprocessing document ${documentId}`, err);
  });

  return getDocument(userId, documentId);
}

export async function regenerateInsights(userId: string, documentId: string) {
  const doc = await assertOwnedDocument(documentId, userId);
  if (doc.status !== "READY") {
    throw new AppError("Document must be ready before regenerating insights", 409);
  }

  try {
    const insights = await generateDocumentInsights(documentId, doc.title);
    await prisma.document.update({
      where: { id: documentId },
      data: {
        summary: insights.summary,
        suggestedQuestions: insights.suggestedQuestions,
        structuredInsights: insights.structuredInsights,
      },
    });
    return getDocument(userId, documentId);
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("regenerateInsights failed", err);
    throw new AppError("Unable to regenerate insights", 502);
  }
}

export async function processDocument(documentId: string) {
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) return;

  const filePath = path.join(uploadAbsolutePath, doc.fileName);

  try {
    await prisma.document.update({
      where: { id: documentId },
      data: { status: "PROCESSING", errorMessage: null },
    });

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

    let summary: string | null = null;
    let suggestedQuestions: string[] | undefined;
    let structuredInsights: object | undefined;

    try {
      const insights = await generateDocumentInsights(documentId, doc.title);
      summary = insights.summary;
      suggestedQuestions = insights.suggestedQuestions;
      structuredInsights = insights.structuredInsights;
    } catch (insightErr) {
      console.error(`Insights generation failed for ${documentId}`, insightErr);
      summary = "Document indexed successfully. Summary could not be generated yet.";
      suggestedQuestions = [
        "What are the main topics covered?",
        "Are there any important dates or deadlines?",
        "What should I pay attention to first?",
      ];
      structuredInsights = { parties: [], deadlines: [], obligations: [], risks: [] };
    }

    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: "READY",
        pageCount,
        errorMessage: null,
        summary,
        suggestedQuestions,
        structuredInsights,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Processing failed";
    console.error(`processDocument ${documentId}:`, message);
    try {
      await prisma.document.update({
        where: { id: documentId },
        data: {
          status: "FAILED",
          errorMessage: message,
        },
      });
    } catch (updateErr) {
      console.error(`Failed to mark document ${documentId} as FAILED`, updateErr);
    }
  }
}

export async function deleteDocument(userId: string, documentId: string) {
  try {
    const doc = await assertOwnedDocument(documentId, userId);
    const filePath = path.join(uploadAbsolutePath, doc.fileName);

    await prisma.document.delete({ where: { id: documentId } });

    try {
      await fs.unlink(filePath);
    } catch {
      // File may already be missing; DB row is the source of truth.
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("deleteDocument failed", err);
    throw new AppError("Unable to delete document", 500);
  }
}
