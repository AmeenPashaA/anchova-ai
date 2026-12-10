import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FileUp, Trash2, MessageSquareText, Loader2 } from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { cn } from "../lib/cn";
import { getErrorMessage } from "../lib/errors";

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

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Library</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-700/75">
            Upload PDFs to index them with embeddings, then open a chat with cited answers.
          </p>
        </div>
        <div>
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
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {documents.map((doc, i) => (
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

              {doc.status === "FAILED" && doc.errorMessage ? (
                <p className="mt-3 text-xs text-red-600">{doc.errorMessage}</p>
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
                <Button variant="ghost" onClick={() => void onDelete(doc.id)} aria-label="Delete">
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
