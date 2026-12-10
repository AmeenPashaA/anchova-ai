import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

export type StructuredInsights = {
  parties: string[];
  deadlines: Array<{ label: string; dateHint?: string }>;
  obligations: string[];
  risks: string[];
};

export type DocumentInsights = {
  summary: string;
  suggestedQuestions: string[];
  structuredInsights: StructuredInsights;
};

function getChatModel() {
  return new ChatOpenAI({
    apiKey: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_CHAT_MODEL,
    temperature: 0.2,
    configuration: {
      baseURL: env.OPENROUTER_BASE_URL,
      defaultHeaders: {
        "HTTP-Referer": env.CLIENT_URL,
        "X-Title": "Anchova AI",
      },
    },
  });
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() || trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Insights response was not JSON");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

function emptyStructured(): StructuredInsights {
  return { parties: [], deadlines: [], obligations: [], risks: [] };
}

function normalizeStructured(raw: unknown): StructuredInsights {
  if (!raw || typeof raw !== "object") return emptyStructured();
  const obj = raw as Record<string, unknown>;
  const parties = Array.isArray(obj.parties)
    ? obj.parties.filter((p): p is string => typeof p === "string").slice(0, 12)
    : [];
  const obligations = Array.isArray(obj.obligations)
    ? obj.obligations.filter((p): p is string => typeof p === "string").slice(0, 12)
    : [];
  const risks = Array.isArray(obj.risks)
    ? obj.risks.filter((p): p is string => typeof p === "string").slice(0, 12)
    : [];
  const deadlines: StructuredInsights["deadlines"] = [];
  if (Array.isArray(obj.deadlines)) {
    for (const d of obj.deadlines) {
      if (!d || typeof d !== "object") continue;
      const row = d as { label?: unknown; dateHint?: unknown };
      if (typeof row.label !== "string") continue;
      const item: StructuredInsights["deadlines"][number] = { label: row.label };
      if (typeof row.dateHint === "string") item.dateHint = row.dateHint;
      deadlines.push(item);
      if (deadlines.length >= 12) break;
    }
  }

  return { parties, deadlines, obligations, risks };
}

/**
 * Executive summary + starter questions + structured “contract radar”
 * (parties / deadlines / obligations / risks) — the open AI chat paste workflow misses this.
 */
export async function generateDocumentInsights(
  documentId: string,
  title: string,
): Promise<DocumentInsights> {
  const chunks = await prisma.documentChunk.findMany({
    where: { documentId },
    orderBy: { chunkIndex: "asc" },
    take: 10,
    select: { content: true },
  });

  const sample = chunks.map((c) => c.content).join("\n\n---\n\n").slice(0, 14000);
  if (!sample.trim()) {
    return {
      summary: "No extractable text was available to summarize.",
      suggestedQuestions: [],
      structuredInsights: emptyStructured(),
    };
  }

  const model = getChatModel();
  const response = await model.invoke([
    new SystemMessage(
      `You are a document intelligence analyst for professionals (legal, ops, HR, finance).
Extract ONLY what is supported by the excerpts. Prefer empty arrays over guessing.
Return ONLY valid JSON:
{
  "summary":"2-4 sentence executive summary",
  "suggestedQuestions":["q1","q2","q3"],
  "structuredInsights":{
    "parties":["..."],
    "deadlines":[{"label":"...","dateHint":"optional"}],
    "obligations":["..."],
    "risks":["..."]
  }
}`,
    ),
    new HumanMessage(`Document title: ${title}\n\nExcerpts:\n${sample}`),
  ]);

  const raw = typeof response.content === "string" ? response.content : String(response.content);

  try {
    const parsed = extractJsonObject(raw) as {
      summary?: string;
      suggestedQuestions?: unknown;
      structuredInsights?: unknown;
    };
    const questions = Array.isArray(parsed.suggestedQuestions)
      ? parsed.suggestedQuestions
          .filter((q): q is string => typeof q === "string" && q.trim().length > 0)
          .slice(0, 5)
      : [];

    return {
      summary: (parsed.summary || "Summary unavailable.").trim(),
      suggestedQuestions: questions,
      structuredInsights: normalizeStructured(parsed.structuredInsights),
    };
  } catch {
    return {
      summary: raw.slice(0, 600),
      suggestedQuestions: [
        "What are the key obligations?",
        "What deadlines or dates are mentioned?",
        "What risks or exceptions should I watch?",
      ],
      structuredInsights: emptyStructured(),
    };
  }
}
