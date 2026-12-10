import { OpenAIEmbeddings } from "@langchain/openai";
import { env } from "../config/env.js";

let embeddingsSingleton: OpenAIEmbeddings | null = null;

function getEmbeddings() {
  if (!embeddingsSingleton) {
    embeddingsSingleton = new OpenAIEmbeddings({
      apiKey: env.OPENROUTER_API_KEY,
      model: env.OPENROUTER_EMBEDDING_MODEL,
      configuration: {
        baseURL: env.OPENROUTER_BASE_URL,
        defaultHeaders: {
          "HTTP-Referer": env.CLIENT_URL,
          "X-Title": "DocuMind AI",
        },
      },
    });
  }
  return embeddingsSingleton;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  return getEmbeddings().embedDocuments(texts);
}

export async function embedQuery(text: string): Promise<number[]> {
  return getEmbeddings().embedQuery(text);
}

export function vectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}
