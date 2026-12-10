import type { SimilarChunk } from "./vector.service.js";
import type { Citation } from "./rag.service.js";
import { env } from "../config/env.js";

export type RetrievalMeta = {
  topK: number;
  maxDistance: number;
  strictMode: boolean;
  bestDistance: number | null;
  avgDistance: number | null;
  passedGate: boolean;
  evidence: Array<{
    chunkId: string;
    chunkIndex: number;
    pageNumber: number | null;
    distance: number;
    relevance: number;
  }>;
};

/**
 * Convert cosine distance to a 0–1 relevance score for UI.
 * distance 0 => 1.0; distance at/above max => ~0.
 */
export function distanceToRelevance(distance: number, maxDistance = env.RAG_MAX_DISTANCE): number {
  const clamped = Math.max(0, Math.min(1, 1 - distance / Math.max(maxDistance, 0.0001)));
  return Number(clamped.toFixed(3));
}

export function buildRetrievalMeta(
  chunks: SimilarChunk[],
  strictMode: boolean,
  maxDistance = env.RAG_MAX_DISTANCE,
): RetrievalMeta {
  const distances = chunks.map((c) => Number(c.distance));
  const best = distances.length ? Math.min(...distances) : null;
  const avg = distances.length
    ? distances.reduce((a, b) => a + b, 0) / distances.length
    : null;

  const passedGate = best !== null && best <= maxDistance;

  return {
    topK: chunks.length,
    maxDistance,
    strictMode,
    bestDistance: best,
    avgDistance: avg === null ? null : Number(avg.toFixed(4)),
    passedGate,
    evidence: chunks.map((c) => ({
      chunkId: c.id,
      chunkIndex: c.chunkIndex,
      pageNumber: c.pageNumber,
      distance: Number(Number(c.distance).toFixed(4)),
      relevance: distanceToRelevance(Number(c.distance), maxDistance),
    })),
  };
}

/**
 * Heuristic confidence: retrieval quality + citation density in the answer.
 * Not a model probability — an explainable product signal for demos/audits.
 */
export function scoreAnswerConfidence(answer: string, citations: Citation[], meta: RetrievalMeta): number {
  if (!meta.passedGate || citations.length === 0) return 0.15;

  const retrievalScore = distanceToRelevance(meta.bestDistance ?? 1);
  const citationMentions = (answer.match(/\[Source\s+\d+\]/gi) || []).length;
  const citationScore = Math.min(1, citationMentions / Math.max(1, Math.min(citations.length, 3)));
  const refusePenalty = /cannot find|not (found|mentioned|stated)|no (relevant|information)/i.test(
    answer,
  )
    ? 0.25
    : 0;

  const raw = retrievalScore * 0.65 + citationScore * 0.35 - refusePenalty;
  return Number(Math.max(0.05, Math.min(0.98, raw)).toFixed(3));
}

export function confidenceLabel(score: number): "high" | "medium" | "low" {
  if (score >= 0.7) return "high";
  if (score >= 0.4) return "medium";
  return "low";
}
