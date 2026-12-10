import { prisma } from "../config/prisma.js";
import { vectorLiteral } from "./embedding.service.js";

export type SimilarChunk = {
  id: string;
  content: string;
  chunkIndex: number;
  pageNumber: number | null;
  distance: number;
};

/** Prisma binds JS arrays as PG arrays and can throw "Command token too long" for 1536-d vectors. */
function sqlVector(embedding: number[]): string {
  const literal = vectorLiteral(embedding);
  if (!/^\[[\-0-9.,eE+]+\]$/.test(literal)) {
    throw new Error("Invalid embedding vector literal");
  }
  return literal;
}

export async function storeChunkEmbeddings(
  rows: Array<{ id: string; embedding: number[] }>,
): Promise<void> {
  for (const row of rows) {
    const vec = sqlVector(row.embedding);
    // Inline validated literal — Prisma/pg bind buffers reject ~1536-d vector strings as params.
    await prisma.$executeRawUnsafe(
      `UPDATE "DocumentChunk" SET embedding = '${vec}'::vector WHERE id = $1`,
      row.id,
    );
  }
}

export async function similaritySearch(
  documentId: string,
  queryEmbedding: number[],
  topK: number,
): Promise<SimilarChunk[]> {
  const vec = sqlVector(queryEmbedding);
  const results = await prisma.$queryRawUnsafe<SimilarChunk[]>(
    `
    SELECT
      id,
      content,
      "chunkIndex",
      "pageNumber",
      (embedding <=> '${vec}'::vector) AS distance
    FROM "DocumentChunk"
    WHERE "documentId" = $1
      AND embedding IS NOT NULL
    ORDER BY embedding <=> '${vec}'::vector
    LIMIT $2
    `,
    documentId,
    topK,
  );
  return results;
}

export type LibraryHit = SimilarChunk & {
  documentId: string;
  documentTitle: string;
};

/** Cross-document semantic search scoped to the owner's READY docs. */
export async function librarySimilaritySearch(
  userId: string,
  queryEmbedding: number[],
  topK: number,
): Promise<LibraryHit[]> {
  const vec = sqlVector(queryEmbedding);
  return prisma.$queryRawUnsafe<LibraryHit[]>(
    `
    SELECT
      c.id,
      c.content,
      c."chunkIndex",
      c."pageNumber",
      c."documentId",
      d.title AS "documentTitle",
      (c.embedding <=> '${vec}'::vector) AS distance
    FROM "DocumentChunk" c
    INNER JOIN "Document" d ON d.id = c."documentId"
    WHERE d."userId" = $1
      AND d.status = 'READY'
      AND c.embedding IS NOT NULL
    ORDER BY c.embedding <=> '${vec}'::vector
    LIMIT $2
    `,
    userId,
    topK,
  );
}
