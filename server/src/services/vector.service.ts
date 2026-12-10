import { prisma } from "../config/prisma.js";
import { vectorLiteral } from "./embedding.service.js";

export type SimilarChunk = {
  id: string;
  content: string;
  chunkIndex: number;
  pageNumber: number | null;
  distance: number;
};

export async function storeChunkEmbeddings(
  rows: Array<{ id: string; embedding: number[] }>,
): Promise<void> {
  for (const row of rows) {
    await prisma.$executeRawUnsafe(
      `UPDATE "DocumentChunk" SET embedding = $1::vector WHERE id = $2`,
      vectorLiteral(row.embedding),
      row.id,
    );
  }
}

export async function similaritySearch(
  documentId: string,
  queryEmbedding: number[],
  topK: number,
): Promise<SimilarChunk[]> {
  const vector = vectorLiteral(queryEmbedding);
  const results = await prisma.$queryRawUnsafe<SimilarChunk[]>(
    `
    SELECT
      id,
      content,
      "chunkIndex",
      "pageNumber",
      (embedding <=> $1::vector) AS distance
    FROM "DocumentChunk"
    WHERE "documentId" = $2
      AND embedding IS NOT NULL
    ORDER BY embedding <=> $1::vector
    LIMIT $3
    `,
    vector,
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
  const vector = vectorLiteral(queryEmbedding);
  return prisma.$queryRawUnsafe<LibraryHit[]>(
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
    ORDER BY c.embedding <=> $1::vector
    LIMIT $3
    `,
    vector,
    userId,
    topK,
  );
}
