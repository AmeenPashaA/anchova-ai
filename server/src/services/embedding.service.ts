import { OpenAIEmbeddings } from "@langchain/openai";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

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
  try {
    return await getEmbeddings().embedDocuments(texts);
  } catch (err) {
    logger.error("embedTexts failed", err);
    throw new Error("Failed to generate document embeddings. Check OPENROUTER_API_KEY.");
  }
}

export async function embedQuery(text: string): Promise<number[]> {
  try {
    return await getEmbeddings().embedQuery(text);
  } catch (err) {
    logger.error("embedQuery failed", err);
    throw new Error("Failed to embed question. Check OPENROUTER_API_KEY.");
  }
}

export function vectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}
