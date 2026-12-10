import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

function getChatModel() {
  return new ChatOpenAI({
    apiKey: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_CHAT_MODEL,
    temperature: 0.2,
    configuration: {
      baseURL: env.OPENROUTER_BASE_URL,
      defaultHeaders: {
        "HTTP-Referer": env.CLIENT_URL,
        "X-Title": "DocuMind AI",
      },
    },
  });
}

export async function suggestTags(documentId: string, title: string): Promise<string[]> {
  const chunks = await prisma.documentChunk.findMany({
    where: { documentId },
    orderBy: { chunkIndex: "asc" },
    take: 6,
    select: { content: true },
  });
  const sample = chunks.map((c) => c.content).join("\n").slice(0, 8000);
  if (!sample.trim()) return [];

  const model = getChatModel();
  const response = await model.invoke([
    new SystemMessage(
      `Suggest 3-8 short lowercase tags for organizing this workplace document.
Return ONLY JSON: {"tags":["msa","privacy",...]}`,
    ),
    new HumanMessage(`Title: ${title}\n\nExcerpts:\n${sample}`),
  ]);
  const raw = typeof response.content === "string" ? response.content : String(response.content);
  try {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    const parsed = JSON.parse(raw.slice(start, end + 1)) as { tags?: unknown };
    if (!Array.isArray(parsed.tags)) return [];
    return parsed.tags
      .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
      .map((t) => t.trim().toLowerCase().slice(0, 40))
      .slice(0, 8);
  } catch {
    return [];
  }
}
