import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FileUp,
  Trash2,
  MessageSquareText,
  Loader2,
  RefreshCw,
  Search,
  GitCompareArrows,
} from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { cn } from "../lib/cn";
import { getErrorMessage } from "../lib/errors";

type StatusFilter = "ALL" | DocumentItem["status"];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusStyles(status: DocumentItem["status"]) {
  if (status === "READY") return "bg-success-soft text-success";
  if (status === "PROCESSING") return "bg-warning-soft text-warning";
  return "bg-danger-soft text-danger";
}

export function LibraryPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const res = await api.get("/documents");
    setDocuments(res.data.data.documents);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load documents"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  useEffect(() => {
    const hasProcessing = documents.some((d) => d.status === "PROCESSING");
    if (!hasProcessing) return;
    const id = window.setInterval(() => {
      void load().catch(() => undefined);
    }, 2500);
    return () => window.clearInterval(id);
  }, [documents, load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      if (statusFilter !== "ALL" && doc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.originalName.toLowerCase().includes(q) ||
        (doc.summary || "").toLowerCase().includes(q)
      );
    });
  }, [documents, query, statusFilter]);

  async function onUpload(file: File | undefined) {
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are allowed");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      await api.post("/documents", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Upload failed"));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this document and its chat history?")) return;
    try {
      await api.delete(`/documents/${id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(getErrorMessage(err, "Delete failed"));
    }
  }

  async function onRetry(id: string) {
    setRetryingId(id);
    setError("");
    try {
      await api.post(`/documents/${id}/retry`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Retry failed"));
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Library</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-700/75">
            Index private PDFs → structured insights → grounded streaming Q&A with confidence.
            Compare two policies when you need agreements vs differences.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/app/compare">
            <Button variant="ghost">
              <GitCompareArrows className="h-4 w-4" />
              Compare
            </Button>
          </Link>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => void onUpload(e.target.files?.[0])}
          />
          <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
            {uploading ? "Uploading…" : "Upload PDF"}
          </Button>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {documents.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-700/40" />
            <input
              className="input-field pl-10"
              placeholder="Search titles or summaries…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {(["ALL", "READY", "PROCESSING", "FAILED"] as StatusFilter[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={cn(
                  "rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider transition",
                  statusFilter === status
                    ? "bg-ink-900 text-foam-50"
                    : "border border-ink-800/10 bg-white/70 text-ink-700 hover:border-tide-500/30",
                )}
              >
                {status === "ALL" ? "All" : status.toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="grid place-items-center py-24">
          <Spinner className="h-8 w-8" />
        </div>
      ) : documents.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="surface flex w-full flex-col items-center justify-center gap-3 border-dashed px-6 py-20 text-center transition hover:border-tide-500/40"
        >
          <FileUp className="h-8 w-8 text-tide-600" />
          <div>
            <p className="font-display text-xl font-700 text-ink-950">Drop your first PDF here</p>
            <p className="mt-1 text-sm text-ink-700/65">Max 15MB · text-based PDFs work best</p>
          </div>
        </button>
      ) : filtered.length === 0 ? (
        <div className="surface px-6 py-12 text-center text-sm text-ink-700/70">
          No documents match your search or filter.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((doc, i) => (
            <motion.article
              key={doc.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="surface flex flex-col p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-700 text-ink-950">{doc.title}</h2>
                  <p className="mt-1 text-xs text-ink-700/60">
                    {formatBytes(doc.fileSize)}
                    {doc.pageCount ? ` · ${doc.pageCount} pages` : ""}
                    {doc._count ? ` · ${doc._count.chunks} chunks` : ""}
                    {doc._count ? ` · ${doc._count.messages} messages` : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
                    statusStyles(doc.status),
                  )}
                >
                  {doc.status === "PROCESSING" ? "Indexing…" : doc.status.toLowerCase()}
                </span>
              </div>

              {doc.summary ? (
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-ink-700/75">{doc.summary}</p>
              ) : null}

              {doc.status === "FAILED" && doc.errorMessage ? (
                <p className="mt-3 text-xs text-danger">{doc.errorMessage}</p>
              ) : null}

              <div className="mt-6 flex items-center gap-2">
                <Link
                  to={`/app/documents/${doc.id}`}
                  className={cn(
                    "btn-primary flex-1",
                    doc.status !== "READY" && "pointer-events-none opacity-50",
                  )}
                >
                  <MessageSquareText className="h-4 w-4" />
                  Open chat
                </Link>
                {doc.status === "FAILED" || doc.status === "READY" ? (
                  <Button
                    variant="ghost"
                    onClick={() => void onRetry(doc.id)}
                    disabled={retryingId === doc.id}
                    aria-label="Re-index"
                    title="Re-index document"
                  >
                    <RefreshCw
                      className={cn("h-4 w-4 text-tide-700", retryingId === doc.id && "animate-spin")}
                    />
                  </Button>
                ) : null}
                <Button variant="ghost" onClick={() => void onDelete(doc.id)} aria-label="Delete">
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
