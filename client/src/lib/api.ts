import axios from "axios";
import { ApiError } from "./errors";

const TOKEN_KEY = "documind_token";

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
    // localStorage may be unavailable in some privacy modes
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

    if (status === 401 && code !== "AUTH_REQUIRED") {
      try {
        // Drop dead sessions on expired/invalid JWT (except bare "need login" before token exists)
        if (localStorage.getItem(TOKEN_KEY) && code && ["TOKEN_EXPIRED", "TOKEN_INVALID"].includes(code)) {
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch {
        // ignore
      }
    }

    return Promise.reject(
      new ApiError(message, {
        status,
        code,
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
  createdAt: string;
};

export type DocumentItem = {
  id: string;
  title: string;
  originalName: string;
  fileSize: number;
  pageCount: number | null;
  status: "PROCESSING" | "READY" | "FAILED";
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { chunks: number; messages: number };
};

export type Citation = {
  chunkId: string;
  chunkIndex: number;
  pageNumber: number | null;
  excerpt: string;
  score: number;
};

export type ChatMessage = {
  id: string;
  documentId: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[] | null;
  createdAt: string;
};
