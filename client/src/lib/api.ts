import axios from "axios";
import { ApiError } from "./errors";
import { notifyError } from "./feedback";

const TOKEN_KEY = "documind_token";
let lastCreditsToastAt = 0;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore
  }
  // Let the browser set multipart boundaries for FormData uploads.
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    if (config.headers && "Content-Type" in config.headers) {
      delete (config.headers as Record<string, unknown>)["Content-Type"];
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status as number | undefined;
    const data = error.response?.data as
      | { message?: string; code?: string; details?: unknown }
      | undefined;

    const message = data?.message || error.message || "Something went wrong";
    const code = data?.code;

    if (status === 401) {
      try {
        if (
          localStorage.getItem(TOKEN_KEY) &&
          code &&
          ["TOKEN_EXPIRED", "TOKEN_INVALID", "ACCOUNT_DISABLED"].includes(code)
        ) {
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch {
        // ignore
      }
    }

    const creditsCode =
      code === "INSUFFICIENT_CREDITS" ||
      (data?.details &&
        typeof data.details === "object" &&
        (data.details as { code?: string }).code === "INSUFFICIENT_CREDITS");

    if (status === 402 || creditsCode) {
      const now = Date.now();
      if (now - lastCreditsToastAt > 2500) {
        lastCreditsToastAt = now;
        notifyError(`${message} Open Billing to top up or upgrade.`);
      }
    }

    return Promise.reject(
      new ApiError(message, {
        status,
        code: code || (creditsCode ? "INSUFFICIENT_CREDITS" : undefined),
        details: data?.details,
      }),
    );
  },
);

export default api;
export { TOKEN_KEY };

export type User = {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  role?: "USER" | "ADMIN";
  plan?: "BASIC" | "PREMIUM";
  creditBalance?: number;
  disabledAt?: string | null;
  createdAt: string;
};

export type StructuredInsights = {
  parties: string[];
  deadlines: Array<{ label: string; dateHint?: string }>;
  obligations: string[];
  risks: string[];
};

export type GlossaryTerm = {
  term: string;
  definition: string;
  pageHint?: string;
};

export type SensitivityReport = {
  scannedChunks: number;
  findingCount: number;
  riskLevel: "low" | "medium" | "high";
  findings: Array<{
    type: string;
    count: number;
    samples: Array<{ excerpt: string; chunkIndex: number; pageNumber: number | null }>;
  }>;
  scannedAt: string;
};

export type DocumentItem = {
  id: string;
  title: string;
  originalName: string;
  fileSize: number;
  pageCount: number | null;
  status: "PROCESSING" | "READY" | "FAILED";
  errorMessage: string | null;
  summary?: string | null;
  suggestedQuestions?: string[] | null;
  structuredInsights?: StructuredInsights | null;
  tags?: string[] | null;
  isFavorite?: boolean;
  isPinned?: boolean;
  lastOpenedAt?: string | null;
  glossary?: GlossaryTerm[] | null;
  sensitivityReport?: SensitivityReport | null;
  redFlags?: Array<{ severity: string; title: string; detail: string }> | null;
  healthScore?: number | null;
  createdAt: string;
  updatedAt: string;
  _count?: { chunks: number; messages: number };
};

export type DocumentNote = {
  id: string;
  documentId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type Citation = {
  chunkId: string;
  chunkIndex: number;
  pageNumber: number | null;
  excerpt: string;
  score: number;
  relevance?: number;
  documentId?: string;
  documentTitle?: string;
};

export type RetrievalMeta = {
  topK: number;
  maxDistance: number;
  strictMode: boolean;
  bestDistance: number | null;
  avgDistance: number | null;
  passedGate: boolean;
  evidence: Array<{
    chunkId: string;
    chunkIndex: number;
    pageNumber: number | null;
    distance: number;
    relevance: number;
  }>;
};

export type AnswerFeedback = "helpful" | "not_helpful";

export type ChatMessage = {
  id: string;
  documentId: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[] | null;
  feedback?: AnswerFeedback | null;
  confidenceScore?: number | null;
  grounded?: boolean | null;
  retrievalMeta?: RetrievalMeta | null;
  strictMode?: boolean;
  createdAt: string;
};

export type CompareExchange = {
  id: string;
  question: string;
  answer: string;
  citations?: Citation[] | null;
  confidenceScore?: number | null;
  grounded?: boolean | null;
  retrievalMeta?: RetrievalMeta | null;
  createdAt: string;
  documentA: { id: string; title: string };
  documentB: { id: string; title: string };
};

type StreamHandlers = {
  onMeta?: (payload: { userMessage: ChatMessage; strictMode?: boolean }) => void;
  onToken?: (token: string) => void;
  onDone?: (payload: {
    assistantMessage: ChatMessage;
    citations: Citation[];
    confidenceScore?: number;
    grounded?: boolean;
    retrievalMeta?: RetrievalMeta;
  }) => void;
  onError?: (message: string) => void;
};

export async function streamChat(
  documentId: string,
  question: string,
  handlers: StreamHandlers,
  options?: { strictMode?: boolean; signal?: AbortSignal },
) {
  const token = localStorage.getItem(TOKEN_KEY);
  const base = import.meta.env.VITE_API_URL || "/api";
  const res = await fetch(`${base}/documents/${documentId}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      question,
      strictMode: options?.strictMode ?? true,
    }),
    signal: options?.signal,
  });

  if (!res.ok || !res.body) {
    let message = "Streaming failed";
    try {
      const data = await res.json();
      message = data.message || message;
    } catch {
      // ignore
    }
    throw new ApiError(message, { status: res.status });
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";

    for (const part of parts) {
      const lines = part.split("\n");
      let event = "message";
      let dataLine = "";
      for (const line of lines) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        if (line.startsWith("data:")) dataLine += line.slice(5).trim();
      }
      if (!dataLine) continue;
      try {
        const data = JSON.parse(dataLine);
        if (event === "meta") handlers.onMeta?.(data);
        if (event === "token") handlers.onToken?.(data.token);
        if (event === "done") handlers.onDone?.(data);
        if (event === "error") handlers.onError?.(data.message || "Stream error");
      } catch {
        // skip malformed chunk
      }
    }
  }
}
