import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

export type RedFlag = {
  severity: "high" | "medium" | "low";
  title: string;
  detail: string;
};

function getChatModel() {
  return new ChatOpenAI({
    apiKey: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_CHAT_MODEL,
    temperature: 0.1,
    configuration: {
      baseURL: env.OPENROUTER_BASE_URL,
      defaultHeaders: {
        "HTTP-Referer": env.CLIENT_URL,
        "X-Title": "DocuMind AI",
      },
    },
  });
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() || trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Red-flag response was not JSON");
  return JSON.parse(candidate.slice(start, end + 1));
}

export async function extractRedFlags(documentId: string, title: string): Promise<RedFlag[]> {
  const chunks = await prisma.documentChunk.findMany({
    where: { documentId },
    orderBy: { chunkIndex: "asc" },
    take: 12,
    select: { content: true },
  });
  const sample = chunks.map((c) => c.content).join("\n\n---\n\n").slice(0, 15000);
  if (!sample.trim()) return [];

  const model = getChatModel();
  const response = await model.invoke([
    new SystemMessage(
      `You are a contract/policy risk analyst. List concrete red flags supported by the text only.
Return ONLY JSON: {"flags":[{"severity":"high|medium|low","title":"...","detail":"..."}]}`,
    ),
    new HumanMessage(`Document: ${title}\n\nExcerpts:\n${sample}`),
  ]);
  const raw = typeof response.content === "string" ? response.content : String(response.content);
  try {
    const parsed = extractJson(raw) as { flags?: unknown };
    if (!Array.isArray(parsed.flags)) return [];
    return parsed.flags
      .map((f) => {
        if (!f || typeof f !== "object") return null;
        const row = f as { severity?: unknown; title?: unknown; detail?: unknown };
        if (typeof row.title !== "string" || typeof row.detail !== "string") return null;
        const severity =
          row.severity === "high" || row.severity === "medium" || row.severity === "low"
            ? row.severity
            : "medium";
        return { severity, title: row.title.trim(), detail: row.detail.trim() } as RedFlag;
      })
      .filter((f): f is RedFlag => Boolean(f))
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function scoreDocumentHealth(input: {
  groundedRatio?: number;
  redFlagCount: number;
  sensitivityFindingCount: number;
}): number {
  let score = 0.85;
  if (typeof input.groundedRatio === "number") {
    score = score * 0.5 + input.groundedRatio * 0.5;
  }
  score -= Math.min(0.4, input.redFlagCount * 0.05);
  score -= Math.min(0.25, input.sensitivityFindingCount * 0.01);
  return Number(Math.max(0.05, Math.min(0.99, score)).toFixed(3));
}
