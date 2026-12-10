import { prisma } from "../config/prisma.js";

export type SensitivityFinding = {
  type: string;
  count: number;
  samples: Array<{ excerpt: string; chunkIndex: number; pageNumber: number | null }>;
};

export type SensitivityReport = {
  scannedChunks: number;
  findingCount: number;
  riskLevel: "low" | "medium" | "high";
  findings: SensitivityFinding[];
  scannedAt: string;
};

const PATTERNS: Array<{ type: string; regex: RegExp }> = [
  { type: "email", regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  {
    type: "phone",
    regex: /\b(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g,
  },
  { type: "ssn_like", regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  {
    type: "credit_card_like",
    regex: /\b(?:\d[ -]*?){13,19}\b/g,
  },
  { type: "iban_like", regex: /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/g },
  {
    type: "secret_keyword",
    regex: /\b(password|api[_ -]?key|secret|private[_ -]?key|bearer)\b/gi,
  },
];

/**
 * Pattern-based PII / secret radar over indexed chunks.
 * Complements RAG by warning before sharing answers externally.
 */
export async function scanDocumentSensitivity(documentId: string): Promise<SensitivityReport> {
  const chunks = await prisma.documentChunk.findMany({
    where: { documentId },
    orderBy: { chunkIndex: "asc" },
    select: { content: true, chunkIndex: true, pageNumber: true },
  });

  const byType = new Map<string, SensitivityFinding>();

  for (const chunk of chunks) {
    for (const pattern of PATTERNS) {
      const matches = chunk.content.match(pattern.regex);
      if (!matches?.length) continue;
      const existing = byType.get(pattern.type) || {
        type: pattern.type,
        count: 0,
        samples: [],
      };
      existing.count += matches.length;
      if (existing.samples.length < 3) {
        const excerpt = chunk.content.slice(0, 160) + (chunk.content.length > 160 ? "…" : "");
        existing.samples.push({
          excerpt,
          chunkIndex: chunk.chunkIndex,
          pageNumber: chunk.pageNumber,
        });
      }
      byType.set(pattern.type, existing);
    }
  }

  const findings = [...byType.values()].sort((a, b) => b.count - a.count);
  const findingCount = findings.reduce((sum, f) => sum + f.count, 0);
  const riskLevel: SensitivityReport["riskLevel"] =
    findingCount >= 15 ? "high" : findingCount >= 4 ? "medium" : "low";

  return {
    scannedChunks: chunks.length,
    findingCount,
    riskLevel,
    findings,
    scannedAt: new Date().toISOString(),
  };
}
