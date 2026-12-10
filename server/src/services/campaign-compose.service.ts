import { randomUUID } from "node:crypto";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { env } from "../config/env.js";
import { embedQuery } from "./embedding.service.js";
import { similaritySearch } from "./vector.service.js";
import { buildRetrievalMeta } from "./grounding.service.js";

export type CampaignSection = {
  id: string;
  type: "hero" | "splitLeft" | "splitRight" | "body" | "cta";
  headline: string;
  body: string;
  imageUrl?: string | null;
  imagePrompt?: string | null;
  citationExcerpts?: string[];
};

const COMPOSE_SYSTEM = `You are DocuMind Campaign Composer for private document marketing outreach.
Create email campaign sections using ONLY the provided document sources.
Never invent product claims, dates, or legal terms not supported by sources.
Return STRICT JSON only (no markdown fences) with this shape:
{
  "subject": "email subject line",
  "sections": [
    {
      "type": "hero"|"splitLeft"|"splitRight"|"body"|"cta",
      "headline": "string",
      "body": "string (1-3 short paragraphs)",
      "imagePrompt": "optional visual description for a marketing image"
    }
  ]
}
Rules:
- Prefer 3-5 sections matching the requested layoutKey.
- For layoutKey "leftImage" lead with splitLeft; for "rightImage" lead with splitRight; for "stacked" use hero+body+cta; for "mixed" use hero + splitLeft + splitRight + cta.
- Include citationExcerpts as short quotes copied from sources when possible.
- Keep tone professional and brandable for B2B marketing.`;

function getChatModel() {
  return new ChatOpenAI({
    apiKey: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_CHAT_MODEL,
    temperature: 0.35,
    configuration: {
      baseURL: env.OPENROUTER_BASE_URL,
      defaultHeaders: {
        "HTTP-Referer": env.CLIENT_URL,
        "X-Title": "DocuMind AI Campaigns",
      },
    },
  });
}

function parseJsonPayload(raw: string): { subject?: string; sections?: unknown[] } {
  const trimmed = raw.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const text = fence ? fence[1].trim() : trimmed;
  return JSON.parse(text) as { subject?: string; sections?: unknown[] };
}

function normalizeSections(
  input: unknown[],
  layoutKey: string,
  citations: string[],
): CampaignSection[] {
  const allowed = new Set(["hero", "splitLeft", "splitRight", "body", "cta"]);
  const rows: CampaignSection[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const type = String(row.type || "body");
    if (!allowed.has(type)) continue;
    rows.push({
      id: randomUUID(),
      type: type as CampaignSection["type"],
      headline: String(row.headline || "Update").slice(0, 160),
      body: String(row.body || "").slice(0, 4000),
      imagePrompt: row.imagePrompt ? String(row.imagePrompt).slice(0, 500) : null,
      imageUrl: null,
      citationExcerpts: Array.isArray(row.citationExcerpts)
        ? row.citationExcerpts.map((c) => String(c).slice(0, 280)).slice(0, 4)
        : citations.slice(0, 2),
    });
  }

  if (rows.length) return rows.slice(0, 6);

  // Fallback skeleton when the model returns nothing usable
  const excerpt = citations[0] || "Grounded on your private document.";
  if (layoutKey === "leftImage") {
    return [
      {
        id: randomUUID(),
        type: "splitLeft",
        headline: "Document-backed update",
        body: excerpt,
        imagePrompt: "Clean professional abstract with documents and teal accents",
        citationExcerpts: citations.slice(0, 2),
      },
      {
        id: randomUUID(),
        type: "cta",
        headline: "Review the details",
        body: "Reply if you need the full evidence pack.",
        citationExcerpts: [],
      },
    ];
  }
  if (layoutKey === "rightImage") {
    return [
      {
        id: randomUUID(),
        type: "splitRight",
        headline: "Document-backed update",
        body: excerpt,
        imagePrompt: "Clean professional abstract with documents and teal accents",
        citationExcerpts: citations.slice(0, 2),
      },
      {
        id: randomUUID(),
        type: "cta",
        headline: "Review the details",
        body: "Reply if you need the full evidence pack.",
        citationExcerpts: [],
      },
    ];
  }
  return [
    {
      id: randomUUID(),
      type: "hero",
      headline: "Private proof, clear outreach",
      body: excerpt,
      imagePrompt: "Brandable hero visual for B2B document intelligence",
      citationExcerpts: citations.slice(0, 2),
    },
    {
      id: randomUUID(),
      type: "body",
      headline: "What changed",
      body: excerpt,
      citationExcerpts: citations.slice(0, 2),
    },
    {
      id: randomUUID(),
      type: "cta",
      headline: "Next step",
      body: "Open the workspace to review citations and evidence.",
      citationExcerpts: [],
    },
  ];
}

export async function composeCampaignSections(input: {
  documentId: string;
  prompt: string;
  layoutKey: string;
  brandName?: string;
}): Promise<{ subject: string; sections: CampaignSection[]; grounded: boolean }> {
  const queryEmbedding = await embedQuery(input.prompt);
  const chunks = await similaritySearch(input.documentId, queryEmbedding, Math.max(env.RAG_TOP_K, 6));
  const meta = buildRetrievalMeta(chunks, true);
  const gated = chunks.filter((c) => Number(c.distance) <= env.RAG_MAX_DISTANCE);
  const usable = gated.length ? gated : chunks.slice(0, 4);
  const excerpts = usable.map((c) => c.content.slice(0, 280));

  const context = usable
    .map((c, i) => {
      const page = c.pageNumber ? ` (page ${c.pageNumber})` : "";
      return `[Source ${i + 1}${page}]\n${c.content}`;
    })
    .join("\n\n---\n\n");

  const model = getChatModel();
  const response = await model.invoke([
    new SystemMessage(COMPOSE_SYSTEM),
    new HumanMessage(
      `Brand: ${input.brandName || "DocuMind"}\nLayoutKey: ${input.layoutKey}\nCampaign prompt: ${input.prompt}\n\nSources:\n${context || "(no chunks)"}\n\nReturn JSON only.`,
    ),
  ]);

  const raw =
    typeof response.content === "string" ? response.content : String(response.content ?? "");

  let subject = input.prompt.slice(0, 90);
  let sections: CampaignSection[] = [];
  try {
    const parsed = parseJsonPayload(raw);
    if (parsed.subject) subject = String(parsed.subject).slice(0, 160);
    sections = normalizeSections(
      Array.isArray(parsed.sections) ? parsed.sections : [],
      input.layoutKey,
      excerpts,
    );
  } catch {
    sections = normalizeSections([], input.layoutKey, excerpts);
  }

  return {
    subject,
    sections,
    grounded: meta.passedGate || gated.length > 0,
  };
}
