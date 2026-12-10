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
import { extractGlossary } from "../../services/glossary.service.js";
import { scanDocumentSensitivity } from "../../services/sensitivity.service.js";
import { suggestTags } from "../../services/autotag.service.js";
import {
  extractRedFlags,
  scoreDocumentHealth,
} from "../../services/redflags.service.js";
import { logActivity } from "../../services/activity.service.js";
import { logger } from "../../utils/logger.js";
import { assertAndConsume, refundCredits, withCredits } from "../billing/credits.service.js";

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
  tags: true,
  isFavorite: true,
  isPinned: true,
  lastOpenedAt: true,
  glossary: true,
  sensitivityReport: true,
  redFlags: true,
  healthScore: true,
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
    logger.error("listDocuments failed", err);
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
    logger.error("getDocument failed", err);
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
      logger.error(`Failed processing document ${doc.id}`, err);
    });

    return doc;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("createDocument failed", err);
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
    logger.error(`Failed reprocessing document ${documentId}`, err);
  });

  return getDocument(userId, documentId);
}

export async function regenerateInsights(userId: string, documentId: string) {
  const doc = await assertOwnedDocument(documentId, userId);
  if (doc.status !== "READY") {
    throw new AppError("Document must be ready before regenerating insights", 409);
  }

  try {
    const { result } = await withCredits(userId, "insights", { documentId }, async () => {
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
    });
    return result;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("regenerateInsights failed", err);
    throw new AppError("Unable to regenerate insights", 502);
  }
}

export async function updateDocumentMeta(
  userId: string,
  documentId: string,
  input: { tags?: string[]; isFavorite?: boolean; isPinned?: boolean; title?: string },
) {
  await assertOwnedDocument(documentId, userId);
  await prisma.document.update({
    where: { id: documentId },
    data: {
      ...(input.tags !== undefined ? { tags: input.tags } : {}),
      ...(input.isFavorite !== undefined ? { isFavorite: input.isFavorite } : {}),
      ...(input.isPinned !== undefined ? { isPinned: input.isPinned } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
    },
  });
  return getDocument(userId, documentId);
}

export async function markOpened(userId: string, documentId: string) {
  await assertOwnedDocument(documentId, userId);
  await prisma.document.update({
    where: { id: documentId },
    data: { lastOpenedAt: new Date() },
  });
  return getDocument(userId, documentId);
}

export async function listChunks(userId: string, documentId: string) {
  await assertOwnedDocument(documentId, userId);
  return prisma.documentChunk.findMany({
    where: { documentId },
    orderBy: { chunkIndex: "asc" },
    select: {
      id: true,
      chunkIndex: true,
      pageNumber: true,
      tokenCount: true,
      content: true,
    },
  });
}

export async function autoTagDocument(userId: string, documentId: string) {
  const doc = await assertOwnedDocument(documentId, userId);
  if (doc.status !== "READY") throw new AppError("Document must be READY", 409);

  const { result } = await withCredits(userId, "auto_tag", { documentId }, async () => {
    const suggested = await suggestTags(documentId, doc.title);
    const existing = Array.isArray(doc.tags) ? (doc.tags as string[]) : [];
    const merged = [...new Set([...existing, ...suggested])].slice(0, 20);
    await prisma.document.update({
      where: { id: documentId },
      data: { tags: merged },
    });
    await logActivity({
      userId,
      documentId,
      type: "auto_tag",
      summary: `Auto-tagged “${doc.title}” (${suggested.length} suggestions)`,
    });
    return getDocument(userId, documentId);
  });
  return result;
}

export async function runRedFlagScan(userId: string, documentId: string) {
  const doc = await assertOwnedDocument(documentId, userId);
  if (doc.status !== "READY") throw new AppError("Document must be READY", 409);

  const { result } = await withCredits(userId, "red_flags", { documentId }, async () => {
    const flags = await extractRedFlags(documentId, doc.title);
    const sensitivity = doc.sensitivityReport as { findingCount?: number } | null;
    const healthScore = scoreDocumentHealth({
      redFlagCount: flags.length,
      sensitivityFindingCount: sensitivity?.findingCount || 0,
    });
    await prisma.document.update({
      where: { id: documentId },
      data: { redFlags: flags, healthScore },
    });
    await logActivity({
      userId,
      documentId,
      type: "red_flag_scan",
      summary: `Red-flag scan on “${doc.title}” found ${flags.length} flags`,
    });
    return getDocument(userId, documentId);
  });
  return result;
}

export async function bulkUpdateDocuments(
  userId: string,
  input: {
    documentIds: string[];
    isFavorite?: boolean;
    isPinned?: boolean;
    addTag?: string;
  },
) {
  const owned = await prisma.document.findMany({
    where: { userId, id: { in: input.documentIds } },
    select: { id: true, tags: true },
  });
  if (!owned.length) throw new AppError("No matching documents", 404);

  for (const doc of owned) {
    const tags = Array.isArray(doc.tags) ? [...(doc.tags as string[])] : [];
    if (input.addTag && !tags.includes(input.addTag)) tags.push(input.addTag);
    await prisma.document.update({
      where: { id: doc.id },
      data: {
        ...(input.isFavorite !== undefined ? { isFavorite: input.isFavorite } : {}),
        ...(input.isPinned !== undefined ? { isPinned: input.isPinned } : {}),
        ...(input.addTag ? { tags: tags.slice(0, 20) } : {}),
      },
    });
  }

  return listDocuments(userId);
}

export async function bulkDeleteDocuments(userId: string, documentIds: string[]) {
  const owned = await prisma.document.findMany({
    where: { userId, id: { in: documentIds } },
    select: { id: true },
  });
  const ids = owned.map((d) => d.id);
  if (!ids.length) return { deleted: 0 };
  await prisma.document.deleteMany({ where: { id: { in: ids }, userId } });
  return { deleted: ids.length };
}

export async function regenerateGlossary(userId: string, documentId: string) {
  const doc = await assertOwnedDocument(documentId, userId);
  if (doc.status !== "READY") {
    throw new AppError("Document must be ready before extracting glossary", 409);
  }
  try {
    const { result } = await withCredits(userId, "glossary", { documentId }, async () => {
      const terms = await extractGlossary(documentId, doc.title);
      await prisma.document.update({
        where: { id: documentId },
        data: { glossary: terms },
      });
      return getDocument(userId, documentId);
    });
    return result;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("regenerateGlossary failed", err);
    throw new AppError("Unable to extract glossary", 502);
  }
}

export async function runSensitivityScan(userId: string, documentId: string) {
  const doc = await assertOwnedDocument(documentId, userId);
  if (doc.status !== "READY") {
    throw new AppError("Document must be ready before sensitivity scan", 409);
  }
  try {
    const { result } = await withCredits(userId, "sensitivity", { documentId }, async () => {
      const report = await scanDocumentSensitivity(documentId);
      await prisma.document.update({
        where: { id: documentId },
        data: { sensitivityReport: report },
      });
      return getDocument(userId, documentId);
    });
    return result;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("runSensitivityScan failed", err);
    throw new AppError("Unable to run sensitivity scan", 500);
  }
}

export async function processDocument(documentId: string) {
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) return;

  const filePath = path.join(uploadAbsolutePath, doc.fileName);
  let consumed = false;

  try {
    await assertAndConsume(doc.userId, "document_ingest", { documentId });
    consumed = true;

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
      logger.error(`Insights generation failed for ${documentId}`, insightErr);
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
    if (consumed) {
      await refundCredits(doc.userId, "document_ingest", { documentId }).catch((refundErr) => {
        logger.error(`Refund after ingest failure ${documentId}`, refundErr);
      });
    }

    const insufficient =
      error instanceof AppError &&
      (error.details as { code?: string } | undefined)?.code === "INSUFFICIENT_CREDITS";
    const message = insufficient
      ? "Not enough credits to index this PDF. Top up or upgrade on Billing."
      : error instanceof Error
        ? error.message
        : "Processing failed";
    logger.error(
      `processDocument ${documentId}: ${message}`,
      error instanceof Error ? error.stack : error,
    );
    try {
      await prisma.document.update({
        where: { id: documentId },
        data: {
          status: "FAILED",
          errorMessage: message,
        },
      });
    } catch (updateErr) {
      logger.error(`Failed to mark document ${documentId} as FAILED`, updateErr);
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
    logger.error("deleteDocument failed", err);
    throw new AppError("Unable to delete document", 500);
  }
}
