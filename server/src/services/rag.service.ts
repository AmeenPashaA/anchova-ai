import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { env } from "../config/env.js";
import { embedQuery } from "./embedding.service.js";
import { similaritySearch, type SimilarChunk } from "./vector.service.js";

export type Citation = {
  chunkId: string;
  chunkIndex: number;
  pageNumber: number | null;
  excerpt: string;
  score: number;
};

export type RagAnswer = {
  answer: string;
  citations: Citation[];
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
        "X-Title": "DocuMind AI",
      },
    },
  });
}

function buildContext(chunks: SimilarChunk[]): string {
  return chunks
    .map((chunk, i) => {
      const page = chunk.pageNumber ? ` (page ${chunk.pageNumber})` : "";
      return `[Source ${i + 1}${page}]\n${chunk.content}`;
    })
    .join("\n\n---\n\n");
}

export async function answerQuestion(documentId: string, question: string): Promise<RagAnswer> {
  try {
    const queryEmbedding = await embedQuery(question);
    const chunks = await similaritySearch(documentId, queryEmbedding, env.RAG_TOP_K);

    if (chunks.length === 0) {
      return {
        answer:
          "I could not find relevant passages in this document. Try rephrasing, or ensure the document finished processing.",
        citations: [],
      };
    }

    const context = buildContext(chunks);
    const model = getChatModel();

    const response = await model.invoke([
      new SystemMessage(
        `You are DocuMind AI, a precise document assistant.
Answer ONLY using the provided sources.
If the answer is not in the sources, say you cannot find it in the document.
When you use a source, cite it inline like [Source 1].
Be concise, clear, and professional.`,
      ),
      new HumanMessage(
        `Sources:\n${context}\n\nQuestion: ${question}\n\nAnswer with citations.`,
      ),
    ]);

    const answer =
      typeof response.content === "string" ? response.content : String(response.content);

    const citations: Citation[] = chunks.map((chunk) => ({
      chunkId: chunk.id,
      chunkIndex: chunk.chunkIndex,
      pageNumber: chunk.pageNumber,
      excerpt: chunk.content.slice(0, 280) + (chunk.content.length > 280 ? "…" : ""),
      score: Number(chunk.distance),
    }));

    return { answer, citations };
  } catch (err) {
    console.error("answerQuestion failed", err);
    throw err;
  }
}
