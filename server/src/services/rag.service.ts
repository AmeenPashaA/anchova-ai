import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { env } from "../config/env.js";
import { embedQuery } from "./embedding.service.js";
import { similaritySearch, type SimilarChunk } from "./vector.service.js";
import {
  buildRetrievalMeta,
  scoreAnswerConfidence,
  type RetrievalMeta,
} from "./grounding.service.js";

export type Citation = {
  chunkId: string;
  chunkIndex: number;
  pageNumber: number | null;
  excerpt: string;
  score: number;
  documentId?: string;
  documentTitle?: string;
  relevance?: number;
};

export type RagAnswer = {
  answer: string;
  citations: Citation[];
  confidenceScore: number;
  grounded: boolean;
  retrievalMeta: RetrievalMeta;
};

const SYSTEM_PROMPT = `You are DocuMind AI, a precise document assistant for private workplace documents.
Answer ONLY using the provided sources.
If the answer is not in the sources, say you cannot find it in the document.
When you use a source, cite it inline like [Source 1].
Be concise, clear, and professional. Never invent policy, dates, or clauses.`;

const COMPARE_SYSTEM = `You are DocuMind AI comparing two private documents (A and B).
Explain agreements and differences using ONLY the provided sources.
Label evidence as [A1], [A2], [B1], etc.
If one document is silent, say so explicitly. Never invent clauses.`;

function getChatModel(streaming = false) {
  return new ChatOpenAI({
    apiKey: env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_CHAT_MODEL,
    temperature: 0.15,
    streaming,
    configuration: {
      baseURL: env.OPENROUTER_BASE_URL,
      defaultHeaders: {
        "HTTP-Referer": env.CLIENT_URL,
        "X-Title": "DocuMind AI",
      },
    },
  });
}

function buildContext(chunks: SimilarChunk[], prefix = "Source"): string {
  return chunks
    .map((chunk, i) => {
      const page = chunk.pageNumber ? ` (page ${chunk.pageNumber})` : "";
      return `[${prefix} ${i + 1}${page}]\n${chunk.content}`;
    })
    .join("\n\n---\n\n");
}

function toCitations(
  chunks: SimilarChunk[],
  extras?: { documentId?: string; documentTitle?: string },
): Citation[] {
  return chunks.map((chunk) => ({
    chunkId: chunk.id,
    chunkIndex: chunk.chunkIndex,
    pageNumber: chunk.pageNumber,
    excerpt: chunk.content.slice(0, 280) + (chunk.content.length > 280 ? "…" : ""),
    score: Number(chunk.distance),
    relevance: Number((1 - Math.min(1, Number(chunk.distance) / env.RAG_MAX_DISTANCE)).toFixed(3)),
    documentId: extras?.documentId,
    documentTitle: extras?.documentTitle,
  }));
}

const NOT_FOUND =
  "I could not find this in the uploaded document with enough confidence. Try a more specific question, or turn off Strict mode to allow broader matches.";

async function retrieve(documentId: string, question: string) {
  const queryEmbedding = await embedQuery(question);
  return similaritySearch(documentId, queryEmbedding, env.RAG_TOP_K);
}

/** Strict mode: drop weak cosine hits above RAG_MAX_DISTANCE (anti-hallucination gate). */
function gateChunks(chunks: SimilarChunk[], strictMode: boolean) {
  const meta = buildRetrievalMeta(chunks, strictMode);
  if (!strictMode) return { chunks, meta, blocked: false };
  if (!meta.passedGate) return { chunks: [], meta, blocked: true };
  const filtered = chunks.filter((c) => Number(c.distance) <= env.RAG_MAX_DISTANCE);
  return {
    chunks: filtered,
    meta: buildRetrievalMeta(filtered.length ? filtered : chunks, strictMode),
    blocked: filtered.length === 0,
  };
}

export async function answerQuestion(
  documentId: string,
  question: string,
  strictMode = env.RAG_STRICT_DEFAULT,
): Promise<RagAnswer> {
  const rawChunks = await retrieve(documentId, question);
  const { chunks, meta, blocked } = gateChunks(rawChunks, strictMode);

  if (blocked || chunks.length === 0) {
    const emptyCitations = toCitations(rawChunks.slice(0, 3));
    return {
      answer: NOT_FOUND,
      citations: emptyCitations,
      confidenceScore: 0.12,
      grounded: false,
      retrievalMeta: meta,
    };
  }

  const context = buildContext(chunks);
  const model = getChatModel(false);
  const response = await model.invoke([
    new SystemMessage(SYSTEM_PROMPT),
    new HumanMessage(`Sources:\n${context}\n\nQuestion: ${question}\n\nAnswer with citations.`),
  ]);
  const answer =
    typeof response.content === "string" ? response.content : String(response.content);
  const citations = toCitations(chunks);

  return {
    answer,
    citations,
    confidenceScore: scoreAnswerConfidence(answer, citations, meta),
    grounded: true,
    retrievalMeta: meta,
  };
}

export async function streamAnswerQuestion(
  documentId: string,
  question: string,
  onToken: (token: string) => void,
  strictMode = env.RAG_STRICT_DEFAULT,
): Promise<RagAnswer> {
  const rawChunks = await retrieve(documentId, question);
  const { chunks, meta, blocked } = gateChunks(rawChunks, strictMode);

  if (blocked || chunks.length === 0) {
    onToken(NOT_FOUND);
    const citations = toCitations(rawChunks.slice(0, 3));
    return {
      answer: NOT_FOUND,
      citations,
      confidenceScore: 0.12,
      grounded: false,
      retrievalMeta: meta,
    };
  }

  const context = buildContext(chunks);
  const model = getChatModel(true);
  const citations = toCitations(chunks);
  let answer = "";

  const stream = await model.stream([
    new SystemMessage(SYSTEM_PROMPT),
    new HumanMessage(`Sources:\n${context}\n\nQuestion: ${question}\n\nAnswer with citations.`),
  ]);

  for await (const chunk of stream) {
    const piece =
      typeof chunk.content === "string"
        ? chunk.content
        : Array.isArray(chunk.content)
          ? chunk.content.map((p) => ("text" in p ? String(p.text) : "")).join("")
          : String(chunk.content ?? "");
    if (!piece) continue;
    answer += piece;
    onToken(piece);
  }

  return {
    answer,
    citations,
    confidenceScore: scoreAnswerConfidence(answer, citations, meta),
    grounded: true,
    retrievalMeta: meta,
  };
}

export async function compareDocumentsAnswer(input: {
  documentA: { id: string; title: string };
  documentB: { id: string; title: string };
  question: string;
  strictMode?: boolean;
}): Promise<RagAnswer> {
  const strictMode = input.strictMode ?? true;
  const [chunksA, chunksB] = await Promise.all([
    retrieve(input.documentA.id, input.question),
    retrieve(input.documentB.id, input.question),
  ]);

  const gateA = gateChunks(chunksA, strictMode);
  const gateB = gateChunks(chunksB, strictMode);

  const labeledA = gateA.chunks.map((c, i) => ({
    ...c,
    _label: `A${i + 1}`,
  }));
  const labeledB = gateB.chunks.map((c, i) => ({
    ...c,
    _label: `B${i + 1}`,
  }));

  if (labeledA.length === 0 && labeledB.length === 0) {
    const meta = buildRetrievalMeta([...chunksA, ...chunksB].slice(0, 6), strictMode);
    return {
      answer:
        "Neither document returned strong enough evidence for this question in Strict mode. Try a narrower question or disable Strict mode.",
      citations: [
        ...toCitations(chunksA.slice(0, 2), {
          documentId: input.documentA.id,
          documentTitle: input.documentA.title,
        }),
        ...toCitations(chunksB.slice(0, 2), {
          documentId: input.documentB.id,
          documentTitle: input.documentB.title,
        }),
      ],
      confidenceScore: 0.1,
      grounded: false,
      retrievalMeta: meta,
    };
  }

  const contextA = labeledA
    .map((c) => `[${c._label}${c.pageNumber ? ` p.${c.pageNumber}` : ""} | ${input.documentA.title}]\n${c.content}`)
    .join("\n\n---\n\n");
  const contextB = labeledB
    .map((c) => `[${c._label}${c.pageNumber ? ` p.${c.pageNumber}` : ""} | ${input.documentB.title}]\n${c.content}`)
    .join("\n\n---\n\n");

  const model = getChatModel(false);
  const response = await model.invoke([
    new SystemMessage(COMPARE_SYSTEM),
    new HumanMessage(
      `Document A: ${input.documentA.title}\nSources A:\n${contextA || "(no strong matches)"}\n\nDocument B: ${input.documentB.title}\nSources B:\n${contextB || "(no strong matches)"}\n\nQuestion: ${input.question}\n\nCompare with citations.`,
    ),
  ]);

  const answer =
    typeof response.content === "string" ? response.content : String(response.content);

  const citations = [
    ...toCitations(gateA.chunks, {
      documentId: input.documentA.id,
      documentTitle: input.documentA.title,
    }),
    ...toCitations(gateB.chunks, {
      documentId: input.documentB.id,
      documentTitle: input.documentB.title,
    }),
  ];

  const meta = buildRetrievalMeta([...gateA.chunks, ...gateB.chunks], strictMode);
  return {
    answer,
    citations,
    confidenceScore: scoreAnswerConfidence(answer, citations, meta),
    grounded: meta.passedGate,
    retrievalMeta: meta,
  };
}
