import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("documind_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.message || error.message || "Something went wrong";
    return Promise.reject(new Error(message));
  },
);

export default api;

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
