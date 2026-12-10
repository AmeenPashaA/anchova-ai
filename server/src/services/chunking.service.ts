import { env } from "../config/env.js";

export type TextChunk = {
  content: string;
  chunkIndex: number;
  pageNumber?: number;
};

/**
 * Character-based recursive splitter with overlap.
 * Keeps chunks interview-simple while good enough for RAG demos.
 */
export function splitText(
  text: string,
  chunkSize = env.CHUNK_SIZE,
  overlap = env.CHUNK_OVERLAP,
): TextChunk[] {
  const cleaned = text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
  if (!cleaned) return [];

  const chunks: TextChunk[] = [];
  let start = 0;
  let index = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);

    if (end < cleaned.length) {
      const slice = cleaned.slice(start, end);
      const breakAt = Math.max(slice.lastIndexOf("\n\n"), slice.lastIndexOf(". "), slice.lastIndexOf("\n"));
      if (breakAt > chunkSize * 0.4) {
        end = start + breakAt + 1;
      }
    }

    const content = cleaned.slice(start, end).trim();
    if (content) {
      chunks.push({ content, chunkIndex: index++ });
    }

    if (end >= cleaned.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}
