import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

export type GlossaryTerm = {
  term: string;
  definition: string;
  pageHint?: string;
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
  if (start === -1 || end === -1) throw new Error("Glossary response was not JSON");
  return JSON.parse(candidate.slice(start, end + 1));
}

export async function extractGlossary(documentId: string, title: string): Promise<GlossaryTerm[]> {
  const chunks = await prisma.documentChunk.findMany({
    where: { documentId },
    orderBy: { chunkIndex: "asc" },
    take: 14,
    select: { content: true, pageNumber: true },
  });
  const sample = chunks.map((c) => c.content).join("\n\n---\n\n").slice(0, 16000);
  if (!sample.trim()) return [];

  const model = getChatModel();
  const response = await model.invoke([
    new SystemMessage(
      `Extract defined terms / glossary-style definitions from the document excerpts.
Only include terms that are explicitly defined or strongly explained in the text.
Return ONLY JSON: {"terms":[{"term":"...","definition":"...","pageHint":"optional"}]}`,
    ),
    new HumanMessage(`Document: ${title}\n\nExcerpts:\n${sample}`),
  ]);

  const raw = typeof response.content === "string" ? response.content : String(response.content);
  try {
    const parsed = extractJson(raw) as { terms?: unknown };
    if (!Array.isArray(parsed.terms)) return [];
    return parsed.terms
      .map((t) => {
        if (!t || typeof t !== "object") return null;
        const row = t as { term?: unknown; definition?: unknown; pageHint?: unknown };
        if (typeof row.term !== "string" || typeof row.definition !== "string") return null;
        const item: GlossaryTerm = {
          term: row.term.trim(),
          definition: row.definition.trim(),
        };
        if (typeof row.pageHint === "string") item.pageHint = row.pageHint;
        return item;
      })
      .filter((t): t is GlossaryTerm => Boolean(t))
      .slice(0, 40);
  } catch {
    return [];
  }
}
