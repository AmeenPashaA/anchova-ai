import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { embedQuery } from "../../services/embedding.service.js";
import { librarySimilaritySearch } from "../../services/vector.service.js";
import { distanceToRelevance } from "../../services/grounding.service.js";
import { vectorLiteral } from "../../services/embedding.service.js";
import { logger } from "../../utils/logger.js";
import { withCredits } from "../billing/credits.service.js";

export async function semanticLibrarySearch(
  userId: string,
  query: string,
  topK = env.RAG_TOP_K,
  collectionId?: string,
) {
  try {
    const { result } = await withCredits(
      userId,
      "semantic_search",
      { collectionId: collectionId || null },
      async () => semanticLibrarySearchWork(userId, query, topK, collectionId),
    );
    return result;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("semanticLibrarySearch failed", err);
    throw new AppError("Unable to search your library right now", 502);
  }
}

async function semanticLibrarySearchWork(
  userId: string,
  query: string,
  topK = env.RAG_TOP_K,
  collectionId?: string,
) {
  try {
    if (collectionId) {
      const collection = await prisma.collection.findFirst({
        where: { id: collectionId, userId },
        include: { documents: { select: { documentId: true } } },
      });
      if (!collection) throw new AppError("Collection not found", 404);
      const ids = collection.documents.map((d) => d.documentId);
      if (!ids.length) return [];

      const embedding = await embedQuery(query);
      const vector = vectorLiteral(embedding);
      const hits = await prisma.$queryRawUnsafe<
        Array<{
          id: string;
          content: string;
          chunkIndex: number;
          pageNumber: number | null;
          documentId: string;
          documentTitle: string;
          distance: number;
        }>
      >(
        `
        SELECT
          c.id,
          c.content,
          c."chunkIndex",
          c."pageNumber",
          c."documentId",
          d.title AS "documentTitle",
          (c.embedding <=> $1::vector) AS distance
        FROM "DocumentChunk" c
        INNER JOIN "Document" d ON d.id = c."documentId"
        WHERE d."userId" = $2
          AND d.status = 'READY'
          AND c.embedding IS NOT NULL
          AND c."documentId" = ANY($3::text[])
        ORDER BY c.embedding <=> $1::vector
        LIMIT $4
        `,
        vector,
        userId,
        ids,
        topK,
      );

      return hits.map((h) => ({
        chunkId: h.id,
        documentId: h.documentId,
        documentTitle: h.documentTitle,
        chunkIndex: h.chunkIndex,
        pageNumber: h.pageNumber,
        excerpt: h.content.slice(0, 320) + (h.content.length > 320 ? "…" : ""),
        distance: Number(Number(h.distance).toFixed(4)),
        relevance: distanceToRelevance(Number(h.distance)),
        mode: "semantic" as const,
      }));
    }

    const embedding = await embedQuery(query);
    const hits = await librarySimilaritySearch(userId, embedding, topK);
    return hits.map((h) => ({
      chunkId: h.id,
      documentId: h.documentId,
      documentTitle: h.documentTitle,
      chunkIndex: h.chunkIndex,
      pageNumber: h.pageNumber,
      excerpt: h.content.slice(0, 320) + (h.content.length > 320 ? "…" : ""),
      distance: Number(Number(h.distance).toFixed(4)),
      relevance: distanceToRelevance(Number(h.distance)),
      mode: "semantic" as const,
    }));
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("semanticLibrarySearchWork failed", err);
    throw new AppError("Unable to search your library right now", 502);
  }
}

export async function keywordLibrarySearch(
  userId: string,
  query: string,
  topK = env.RAG_TOP_K,
  collectionId?: string,
) {
  try {
    let documentIds: string[] | undefined;
    if (collectionId) {
      const collection = await prisma.collection.findFirst({
        where: { id: collectionId, userId },
        include: { documents: { select: { documentId: true } } },
      });
      if (!collection) throw new AppError("Collection not found", 404);
      documentIds = collection.documents.map((d) => d.documentId);
      if (!documentIds.length) return [];
    }

    const rows = await prisma.documentChunk.findMany({
      where: {
        content: { contains: query, mode: "insensitive" },
        document: {
          userId,
          status: "READY",
          ...(documentIds ? { id: { in: documentIds } } : {}),
        },
      },
      take: topK,
      orderBy: { chunkIndex: "asc" },
      include: { document: { select: { id: true, title: true } } },
    });

    return rows.map((h) => ({
      chunkId: h.id,
      documentId: h.document.id,
      documentTitle: h.document.title,
      chunkIndex: h.chunkIndex,
      pageNumber: h.pageNumber,
      excerpt: h.content.slice(0, 320) + (h.content.length > 320 ? "…" : ""),
      distance: null as number | null,
      relevance: 0.5,
      mode: "keyword" as const,
    }));
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("keywordLibrarySearch failed", err);
    throw new AppError("Unable to run keyword search", 500);
  }
}
