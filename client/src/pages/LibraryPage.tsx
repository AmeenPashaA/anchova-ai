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
  Star,
  Pin,
  Tags,
  Library,
  Pencil,
  SearchX,
} from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { cn } from "../lib/cn";
import { getErrorMessage } from "../lib/errors";
import { confirmAction, notifyError, notifySuccess } from "../lib/feedback";
import Swal from "sweetalert2";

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
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState<Record<string, string>>({});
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
      if (favoritesOnly && !doc.isFavorite) return false;
      if (statusFilter !== "ALL" && doc.status !== statusFilter) return false;
      if (!q) return true;
      const tags = Array.isArray(doc.tags) ? doc.tags.join(" ") : "";
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.originalName.toLowerCase().includes(q) ||
        (doc.summary || "").toLowerCase().includes(q) ||
        tags.toLowerCase().includes(q)
      );
    });
  }, [documents, query, statusFilter, favoritesOnly]);

  async function onUpload(file: File | undefined) {
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are allowed");
      notifyError("Only PDF files are allowed");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      await api.post("/documents", form);
      await load();
      notifySuccess("PDF uploaded — indexing will start shortly.");
    } catch (err) {
      const message = getErrorMessage(err, "Upload failed");
      setError(message);
      notifyError(message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function onDelete(id: string) {
    const ok = await confirmAction({
      title: "Delete document?",
      text: "This also removes chat history, notes, and embeddings for the file.",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/documents/${id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      notifySuccess("Document deleted.");
    } catch (err) {
      const message = getErrorMessage(err, "Delete failed");
      setError(message);
      notifyError(message);
    }
  }

  async function onToggleFavorite(doc: DocumentItem) {
    try {
      const res = await api.patch(`/documents/${doc.id}`, { isFavorite: !doc.isFavorite });
      const updated = res.data.data.document as DocumentItem;
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    } catch (err) {
      setError(getErrorMessage(err, "Could not update favorite"));
    }
  }

  async function onTogglePin(doc: DocumentItem) {
    try {
      const res = await api.patch(`/documents/${doc.id}`, { isPinned: !doc.isPinned });
      const updated = res.data.data.document as DocumentItem;
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    } catch (err) {
      setError(getErrorMessage(err, "Could not update pin"));
    }
  }

  async function onAutoTag(doc: DocumentItem) {
    try {
      const res = await api.post(`/documents/${doc.id}/auto-tag`);
      const updated = res.data.data.document as DocumentItem;
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    } catch (err) {
      setError(getErrorMessage(err, "Auto-tag failed"));
    }
  }

  function toggleSelect(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function onBulkFavorite() {
    if (!selected.length) return;
    try {
      const res = await api.post("/documents/bulk-update", {
        documentIds: selected,
        isFavorite: true,
      });
      setDocuments(res.data.data.documents);
      setSelected([]);
    } catch (err) {
      setError(getErrorMessage(err, "Bulk update failed"));
    }
  }

  async function onBulkDelete() {
    if (!selected.length) return;
    const ok = await confirmAction({
      title: `Delete ${selected.length} documents?`,
      text: "Chat history and embeddings for these files will be removed.",
      confirmText: "Delete all",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.post("/documents/bulk-delete", { documentIds: selected });
      setDocuments((prev) => prev.filter((d) => !selected.includes(d.id)));
      setSelected([]);
      notifySuccess("Selected documents deleted.");
    } catch (err) {
      const message = getErrorMessage(err, "Bulk delete failed");
      setError(message);
      notifyError(message);
    }
  }

  async function onAddTag(doc: DocumentItem) {
    const next = (tagDraft[doc.id] || "").trim();
    if (!next) return;
    const existing = Array.isArray(doc.tags) ? doc.tags : [];
    if (existing.includes(next)) return;
    try {
      const res = await api.patch(`/documents/${doc.id}`, { tags: [...existing, next].slice(0, 20) });
      const updated = res.data.data.document as DocumentItem;
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setTagDraft((prev) => ({ ...prev, [doc.id]: "" }));
    } catch (err) {
      setError(getErrorMessage(err, "Could not save tag"));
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

  async function onRename(doc: DocumentItem) {
    const result = await Swal.fire({
      title: "Rename document",
      input: "text",
      inputValue: doc.title,
      showCancelButton: true,
      confirmButtonText: "Save",
      cancelButtonText: "Cancel",
      buttonsStyling: false,
      customClass: {
        popup: "dm-swal",
        title: "dm-swal-title",
        confirmButton: "dm-swal-confirm",
        cancelButton: "dm-swal-cancel",
        actions: "dm-swal-actions",
      },
      inputValidator: (value) => (!value?.trim() ? "Title is required" : undefined),
    });
    const next = typeof result.value === "string" ? result.value.trim() : "";
    if (!result.isConfirmed || !next || next === doc.title) return;
    try {
      const res = await api.patch(`/documents/${doc.id}`, { title: next });
      setDocuments((prev) => prev.map((d) => (d.id === doc.id ? res.data.data.document : d)));
    } catch (err) {
      const message = getErrorMessage(err, "Could not rename document");
      setError(message);
      notifyError(message);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
            <Library className="h-3.5 w-3.5" />
            Private corpus
          </p>
          <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Library</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-700/75">
            Private PDF workspace with tags, favorites, grounded chat, playbooks, deadlines, and
            evidence packs — built for real document work, not open-web chat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selected.length > 0 ? (
            <>
              <Button variant="ghost" onClick={() => void onBulkFavorite()}>
                <Star className="h-4 w-4" />
                Favorite {selected.length}
              </Button>
              <Button variant="ghost" onClick={() => void onBulkDelete()}>
                <Trash2 className="h-4 w-4" />
                Delete {selected.length}
              </Button>
            </>
          ) : null}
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
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={cn("chip", favoritesOnly && "chip-active")}
            >
              <Star className="h-3.5 w-3.5" />
              Favorites
            </button>
            {(["ALL", "READY", "PROCESSING", "FAILED"] as StatusFilter[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={cn("chip", statusFilter === status && "chip-active")}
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
          className="surface flex w-full flex-col items-center justify-center gap-3 border-dashed px-6 py-20 text-center transition duration-200 hover:border-tide-500/45 hover:bg-white/85 hover:shadow-md"
        >
          <FileUp className="h-8 w-8 text-tide-600" />
          <div>
            <p className="font-display text-xl font-700 text-ink-950">Drop your first PDF here</p>
            <p className="mt-1 text-sm text-ink-700/65">Max 15MB · text-based PDFs work best</p>
          </div>
        </button>
      ) : filtered.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-6 py-12 text-center">
          <SearchX className="h-7 w-7 text-ink-700/40" />
          <p className="text-sm text-ink-700/70">No documents match your search or filter.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((doc, i) => (
            <motion.article
              key={doc.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="surface-interactive flex flex-col p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-start gap-1.5">
                    <h2 className="font-display text-xl font-700 text-ink-950">{doc.title}</h2>
                    <button
                      type="button"
                      onClick={() => void onRename(doc)}
                      className="icon-btn mt-1 shrink-0"
                      aria-label="Rename document"
                      title="Rename"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-ink-700/60">
                    {formatBytes(doc.fileSize)}
                    {doc.pageCount ? ` · ${doc.pageCount} pages` : ""}
                    {doc._count ? ` · ${doc._count.chunks} chunks` : ""}
                    {doc._count ? ` · ${doc._count.messages} messages` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selected.includes(doc.id)}
                    onChange={() => toggleSelect(doc.id)}
                    aria-label="Select document"
                  />
                  <button
                    type="button"
                    onClick={() => void onTogglePin(doc)}
                    className="icon-btn"
                    aria-label="Toggle pin"
                    title={doc.isPinned ? "Unpin" : "Pin"}
                  >
                    <Pin
                      className={cn(
                        "h-4 w-4",
                        doc.isPinned ? "text-tide-600" : "text-ink-700/40",
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onToggleFavorite(doc)}
                    className="icon-btn"
                    aria-label="Toggle favorite"
                    title={doc.isFavorite ? "Unfavorite" : "Favorite"}
                  >
                    <Star
                      className={cn(
                        "h-4 w-4",
                        doc.isFavorite ? "fill-ember-400 text-ember-500" : "text-ink-700/40",
                      )}
                    />
                  </button>
                  <span
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
                      statusStyles(doc.status),
                    )}
                  >
                    {doc.status === "PROCESSING" ? "Indexing…" : doc.status.toLowerCase()}
                  </span>
                </div>
              </div>

              {doc.summary ? (
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-ink-700/75">{doc.summary}</p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {(Array.isArray(doc.tags) ? doc.tags : []).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-foam-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-800"
                  >
                    {tag}
                  </span>
                ))}
                <input
                  className="input-field h-8 max-w-[140px] px-2 text-xs"
                  placeholder="Add tag"
                  value={tagDraft[doc.id] || ""}
                  onChange={(e) =>
                    setTagDraft((prev) => ({ ...prev, [doc.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void onAddTag(doc);
                    }
                  }}
                />
                {doc.status === "READY" ? (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-tide-700"
                    onClick={() => void onAutoTag(doc)}
                  >
                    <Tags className="h-3 w-3" />
                    Auto-tag
                  </button>
                ) : null}
                {typeof doc.healthScore === "number" ? (
                  <span className="text-[10px] text-ink-700/55">
                    health {Math.round(doc.healthScore * 100)}%
                  </span>
                ) : null}
              </div>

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
