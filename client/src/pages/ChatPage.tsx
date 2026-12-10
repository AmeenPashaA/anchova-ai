import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Send,
  BookOpen,
  Copy,
  Download,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Bookmark,
  StickyNote,
  ScanSearch,
  BookMarked,
  Flag,
  Layers,
  Plus,
  Trash2,
} from "lucide-react";
import api, {
  streamChat,
  type AnswerFeedback,
  type ChatMessage,
  type Citation,
  type DocumentItem,
  type DocumentNote,
  type GlossaryTerm,
  type StructuredInsights,
} from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { cn } from "../lib/cn";
import { getErrorMessage } from "../lib/errors";

function CitationList({ citations }: { citations: Citation[] }) {
  if (!citations.length) return null;
  return (
    <div className="mt-3 space-y-2 border-t border-ink-800/10 pt-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-700/55">
        Evidence from your PDF
      </p>
      {citations.map((c, idx) => (
        <div
          key={c.chunkId}
          className="rounded-xl border border-ink-800/8 bg-white/70 px-3 py-2 text-xs leading-relaxed text-ink-700/80"
        >
          <span className="font-semibold text-tide-700">
            Source {idx + 1}
            {c.pageNumber ? ` · p.${c.pageNumber}` : ""}
            {typeof c.relevance === "number"
              ? ` · relevance ${(c.relevance * 100).toFixed(0)}%`
              : ""}
          </span>
          <p className="mt-1">{c.excerpt}</p>
        </div>
      ))}
    </div>
  );
}

function ConfidenceBadge({ score, grounded }: { score?: number | null; grounded?: boolean | null }) {
  if (typeof score !== "number") return null;
  const label = score >= 0.7 ? "High" : score >= 0.4 ? "Medium" : "Low";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold uppercase tracking-wider",
        score >= 0.7
          ? "bg-success-soft text-success"
          : score >= 0.4
            ? "bg-warning-soft text-warning"
            : "bg-danger-soft text-danger",
      )}
    >
      {grounded ? <ShieldCheck className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
      {label} · {Math.round(score * 100)}%
    </span>
  );
}

function StructuredPanel({ data }: { data: StructuredInsights }) {
  const blocks: Array<{ title: string; items: string[] }> = [
    { title: "Parties", items: data.parties || [] },
    {
      title: "Deadlines",
      items: (data.deadlines || []).map((d) =>
        d.dateHint ? `${d.label} (${d.dateHint})` : d.label,
      ),
    },
    { title: "Obligations", items: data.obligations || [] },
    { title: "Risks", items: data.risks || [] },
  ].filter((b) => b.items.length > 0);

  if (!blocks.length) return null;

  return (
    <div className="surface mb-4 grid gap-3 p-4 sm:grid-cols-2">
      {blocks.map((block) => (
        <div key={block.title}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tide-700">
            {block.title}
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink-800">
            {block.items.slice(0, 5).map((item) => (
              <li key={item} className="border-l-2 border-tide-400/40 pl-2">
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function suggestionsOf(doc: DocumentItem | null): string[] {
  const raw = doc?.suggestedQuestions;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((q) => typeof q === "string");
  return [];
}

function asStructured(doc: DocumentItem | null): StructuredInsights | null {
  const raw = doc?.structuredInsights;
  if (!raw || typeof raw !== "object") return null;
  return raw as StructuredInsights;
}

export function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const [document, setDocument] = useState<DocumentItem | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [strictMode, setStrictMode] = useState(true);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [insightsBusy, setInsightsBusy] = useState(false);
  const [toolBusy, setToolBusy] = useState("");
  const [notes, setNotes] = useState<DocumentNote[]>([]);
  const [noteText, setNoteText] = useState("");
  const [roleTemplates, setRoleTemplates] = useState<string[]>([]);
  const [chunks, setChunks] = useState<
    Array<{ id: string; chunkIndex: number; pageNumber: number | null; content: string }>
  >([]);
  const [showChunks, setShowChunks] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const suggestions = useMemo(() => suggestionsOf(document), [document]);
  const structured = useMemo(() => asStructured(document), [document]);
  const glossary = useMemo(() => {
    const raw = document?.glossary;
    return Array.isArray(raw) ? (raw as GlossaryTerm[]) : [];
  }, [document]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const [docRes, msgRes, notesRes, pbRes] = await Promise.all([
          api.get(`/documents/${id}`),
          api.get(`/documents/${id}/messages`),
          api.get(`/documents/${id}/notes`),
          api.get("/playbooks"),
        ]);
        if (cancelled) return;
        setDocument(docRes.data.data.document);
        setMessages(msgRes.data.data.messages);
        setNotes(notesRes.data.data.notes);
        const playbooks = pbRes.data.data.playbooks as Array<{ questions: string[] }>;
        setRoleTemplates(playbooks.flatMap((p) => p.questions).slice(0, 8));
        void api.post(`/documents/${id}/open`).catch(() => undefined);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load chat"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, asking, streamingText]);

  async function ask(q: string) {
    if (!id || !q.trim() || asking) return;
    setAsking(true);
    setError("");
    setStreamingText("");
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChat(
        id,
        q.trim(),
        {
          onMeta: ({ userMessage }) => {
            setMessages((prev) => [...prev, userMessage]);
          },
          onToken: (token) => {
            setStreamingText((prev) => prev + token);
          },
          onDone: ({ assistantMessage }) => {
            setStreamingText("");
            setMessages((prev) => [...prev, assistantMessage]);
          },
          onError: (message) => {
            setError(message);
            setStreamingText("");
          },
        },
        { strictMode, signal: controller.signal },
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(getErrorMessage(err, "Failed to get answer"));
        setStreamingText("");
      }
    } finally {
      setAsking(false);
    }
  }

  async function onAsk(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setQuestion("");
    await ask(q);
  }

  async function onFeedback(messageId: string, feedback: AnswerFeedback) {
    if (!id) return;
    try {
      const res = await api.post(`/documents/${id}/messages/${messageId}/feedback`, { feedback });
      const updated = res.data.data.message as ChatMessage;
      setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    } catch (err) {
      setError(getErrorMessage(err, "Could not save feedback"));
    }
  }

  async function onCopyLast() {
    const last = [...messages].reverse().find((m) => m.role === "assistant");
    if (!last) return;
    await navigator.clipboard.writeText(last.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  function onExport() {
    const lines = [
      `# DocuMind chat — ${document?.title || "document"}`,
      "",
      ...messages.map((m) => {
        const meta =
          m.role === "assistant" && typeof m.confidenceScore === "number"
            ? `\n_Confidence: ${Math.round(m.confidenceScore * 100)}% · grounded: ${m.grounded ? "yes" : "no"}_\n`
            : "";
        return `## ${m.role === "user" ? "You" : "DocuMind"}${meta}\n${m.content}\n`;
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement("a");
    a.href = url;
    a.download = `${(document?.title || "documind-chat").replace(/\s+/g, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function onExportHtml() {
    const body = messages
      .map((m) => {
        const role = m.role === "user" ? "You" : "DocuMind";
        const conf =
          m.role === "assistant" && typeof m.confidenceScore === "number"
            ? `<p><em>Confidence ${Math.round(m.confidenceScore * 100)}% · grounded: ${m.grounded ? "yes" : "no"}</em></p>`
            : "";
        return `<section><h2>${role}</h2>${conf}<p>${m.content.replace(/</g, "&lt;").replace(/\n/g, "<br/>")}</p></section>`;
      })
      .join("\n");
    const html = `<!doctype html><html><head><meta charset="utf-8"/><title>${document?.title || "DocuMind chat"}</title></head><body><h1>${document?.title || "DocuMind chat"}</h1>${body}</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement("a");
    a.href = url;
    a.download = `${(document?.title || "documind-chat").replace(/\s+/g, "-").toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onRegenerateInsights() {
    if (!id) return;
    setInsightsBusy(true);
    setError("");
    try {
      const res = await api.post(`/documents/${id}/insights`);
      setDocument(res.data.data.document);
    } catch (err) {
      setError(getErrorMessage(err, "Could not regenerate insights"));
    } finally {
      setInsightsBusy(false);
    }
  }

  async function onBookmark(messageId: string) {
    if (!id) return;
    try {
      await api.post("/bookmarks", { documentId: id, messageId });
    } catch (err) {
      setError(getErrorMessage(err, "Could not bookmark answer"));
    }
  }

  async function onGlossary() {
    if (!id) return;
    setToolBusy("glossary");
    setError("");
    try {
      const res = await api.post(`/documents/${id}/glossary`);
      setDocument(res.data.data.document);
    } catch (err) {
      setError(getErrorMessage(err, "Glossary extraction failed"));
    } finally {
      setToolBusy("");
    }
  }

  async function onSensitivity() {
    if (!id) return;
    setToolBusy("sensitivity");
    setError("");
    try {
      const res = await api.post(`/documents/${id}/sensitivity`);
      setDocument(res.data.data.document);
    } catch (err) {
      setError(getErrorMessage(err, "Sensitivity scan failed"));
    } finally {
      setToolBusy("");
    }
  }

  async function onAddNote(e: FormEvent) {
    e.preventDefault();
    if (!id || !noteText.trim()) return;
    try {
      const res = await api.post(`/documents/${id}/notes`, { content: noteText.trim() });
      setNotes((prev) => [res.data.data.note, ...prev]);
      setNoteText("");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save note"));
    }
  }

  async function onDeleteNote(noteId: string) {
    if (!id) return;
    try {
      await api.delete(`/documents/${id}/notes/${noteId}`);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete note"));
    }
  }

  async function onEvidencePack() {
    if (!id) return;
    setToolBusy("evidence");
    setError("");
    try {
      await api.post("/evidence-packs", { documentId: id });
    } catch (err) {
      setError(getErrorMessage(err, "Could not create evidence pack"));
    } finally {
      setToolBusy("");
    }
  }

  async function onRedFlags() {
    if (!id) return;
    setToolBusy("redflags");
    setError("");
    try {
      const res = await api.post(`/documents/${id}/red-flags`);
      setDocument(res.data.data.document);
    } catch (err) {
      setError(getErrorMessage(err, "Red-flag scan failed"));
    } finally {
      setToolBusy("");
    }
  }

  async function onLoadChunks() {
    if (!id) return;
    setToolBusy("chunks");
    try {
      const res = await api.get(`/documents/${id}/chunks`);
      setChunks(res.data.data.chunks);
      setShowChunks(true);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load chunks"));
    } finally {
      setToolBusy("");
    }
  }

  async function onRegenerate(messageId: string) {
    if (!id) return;
    try {
      const res = await api.post(`/documents/${id}/messages/${messageId}/regenerate`, {
        strictMode,
      });
      const updated = res.data.data.message as ChatMessage;
      setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    } catch (err) {
      setError(getErrorMessage(err, "Regenerate failed"));
    }
  }

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <Link
            to="/app/library"
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-700/70 transition duration-150 hover:gap-2 hover:text-ink-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Library
          </Link>
          <h1 className="font-display text-3xl font-700 tracking-tight text-ink-950">
            {document?.title || "Document"}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-700/60">
            <BookOpen className="h-3.5 w-3.5" />
            Private RAG · citations · confidence · not general web chat
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" onClick={() => void onCopyLast()} title="Copy last answer">
            <Copy className="h-4 w-4" />
            {copied ? "Copied" : null}
          </Button>
          <Button variant="ghost" onClick={onExport} title="Export chat as Markdown">
            <Download className="h-4 w-4" />
            MD
          </Button>
          <Button variant="ghost" onClick={onExportHtml} title="Export chat as HTML">
            HTML
          </Button>
        </div>
      </div>

      {document?.summary ? (
        <div className="surface mb-4 p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-tide-700">
              <Sparkles className="h-3.5 w-3.5" />
              Executive summary
            </p>
            <Button
              variant="ghost"
              className="px-2 py-1 text-xs"
              disabled={insightsBusy || document.status !== "READY"}
              onClick={() => void onRegenerateInsights()}
            >
              <RefreshCw className={cn("h-3.5 w-3.5", insightsBusy && "animate-spin")} />
              Refresh
            </Button>
          </div>
          <p className="text-sm leading-relaxed text-ink-800">{document.summary}</p>
        </div>
      ) : null}

      {structured ? <StructuredPanel data={structured} /> : null}

      <div className="mb-4 flex flex-wrap gap-2">
        <Button
          variant="ghost"
          disabled={toolBusy === "glossary" || document?.status !== "READY"}
          onClick={() => void onGlossary()}
        >
          <BookMarked className="h-4 w-4" />
          {toolBusy === "glossary" ? "Extracting…" : "Glossary"}
        </Button>
        <Button
          variant="ghost"
          disabled={toolBusy === "sensitivity" || document?.status !== "READY"}
          onClick={() => void onSensitivity()}
        >
          <ScanSearch className="h-4 w-4" />
          {toolBusy === "sensitivity" ? "Scanning…" : "PII scan"}
        </Button>
        <Button
          variant="ghost"
          disabled={toolBusy === "evidence" || document?.status !== "READY"}
          onClick={() => void onEvidencePack()}
        >
          <Download className="h-4 w-4" />
          {toolBusy === "evidence" ? "Packing…" : "Evidence pack"}
        </Button>
        <Button
          variant="ghost"
          disabled={toolBusy === "redflags" || document?.status !== "READY"}
          onClick={() => void onRedFlags()}
        >
          <Flag className="h-4 w-4" />
          {toolBusy === "redflags" ? "Scanning…" : "Red flags"}
        </Button>
        <Button
          variant="ghost"
          disabled={toolBusy === "chunks" || document?.status !== "READY"}
          onClick={() => void onLoadChunks()}
        >
          <Layers className="h-4 w-4" />
          Chunks
        </Button>
      </div>

      {Array.isArray(document?.redFlags) && document.redFlags.length > 0 ? (
        <div className="surface mb-4 space-y-2 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ember-500">
            Red flags · health{" "}
            {typeof document.healthScore === "number"
              ? `${Math.round(document.healthScore * 100)}%`
              : "n/a"}
          </p>
          {document.redFlags.slice(0, 6).map((f) => (
            <div key={f.title} className="border-l-2 border-ember-400/50 pl-2 text-xs">
              <span className="font-semibold text-ink-950">
                [{f.severity}] {f.title}
              </span>
              <p className="mt-0.5 text-ink-700/80">{f.detail}</p>
            </div>
          ))}
        </div>
      ) : null}

      {showChunks ? (
        <div className="surface mb-4 max-h-64 space-y-2 overflow-y-auto p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tide-700">
            Chunk explorer ({chunks.length})
          </p>
          {chunks.slice(0, 30).map((c) => (
            <div key={c.id} className="border-b border-ink-800/10 pb-2 text-xs text-ink-700/80">
              <span className="font-semibold text-ink-900">
                #{c.chunkIndex}
                {c.pageNumber ? ` p.${c.pageNumber}` : ""}
              </span>
              <p className="mt-1 line-clamp-3">{c.content}</p>
            </div>
          ))}
        </div>
      ) : null}

      {document?.sensitivityReport ? (
        <div className="surface mb-4 p-4 text-xs text-ink-800">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tide-700">
            Sensitivity · {document.sensitivityReport.riskLevel} risk
          </p>
          <p className="mt-2">
            {document.sensitivityReport.findingCount} pattern hits across{" "}
            {document.sensitivityReport.scannedChunks} chunks
            {document.sensitivityReport.findings.length
              ? ` (${document.sensitivityReport.findings.map((f) => f.type).join(", ")})`
              : ""}
          </p>
        </div>
      ) : null}

      {glossary.length > 0 ? (
        <div className="surface mb-4 space-y-2 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tide-700">
            Defined terms
          </p>
          {glossary.slice(0, 8).map((term) => (
            <div key={term.term} className="border-l-2 border-tide-400/40 pl-2 text-xs">
              <span className="font-semibold text-ink-950">{term.term}</span>
              <p className="mt-0.5 text-ink-700/80">{term.definition}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="surface mb-4 p-4">
        <p className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-tide-700">
          <StickyNote className="h-3.5 w-3.5" />
          Notes
        </p>
        <form onSubmit={onAddNote} className="mb-3 flex gap-2">
          <input
            className="input-field"
            placeholder="Private note about this document…"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
          <Button type="submit" disabled={!noteText.trim()}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </form>
        <ul className="space-y-2">
          {notes.slice(0, 5).map((note) => (
            <li
              key={note.id}
              className="flex items-start justify-between gap-2 text-xs leading-relaxed text-ink-700/80"
            >
              <span className="min-w-0 flex-1">{note.content}</span>
              <button
                type="button"
                className="icon-btn shrink-0"
                aria-label="Delete note"
                title="Delete note"
                onClick={() => void onDeleteNote(note.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {(suggestions.length > 0 || roleTemplates.length > 0) && messages.length === 0 ? (
        <div className="mb-4 space-y-3">
          {suggestions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={asking || document?.status !== "READY"}
                  onClick={() => void ask(q)}
                  className="rounded-xl border border-ink-800/10 bg-white/70 px-3 py-2 text-left text-xs font-medium text-ink-800 transition duration-150 ease-out hover:border-tide-500/40 hover:bg-white hover:shadow-sm disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          ) : null}
          {roleTemplates.length > 0 ? (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-700/55">
                Role templates
              </p>
              <div className="flex flex-wrap gap-2">
                {roleTemplates.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={asking || document?.status !== "READY"}
                    onClick={() => void ask(q)}
                    className="rounded-xl border border-dashed border-ink-800/15 bg-white/50 px-3 py-2 text-left text-xs font-medium text-ink-800 transition duration-150 ease-out hover:border-tide-500/40 hover:bg-white/80 disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="surface flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {messages.length === 0 && !asking ? (
            <div className="grid h-full min-h-[200px] place-items-center text-center">
              <div>
                <p className="font-display text-xl font-700 text-ink-950">Grounded Q&A</p>
                <p className="mt-2 text-sm text-ink-700/65">
                  Answers must come from this PDF. Strict mode refuses weak matches.
                </p>
              </div>
            </div>
          ) : null}

          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "rounded-br-md bg-ink-900 text-foam-50"
                    : "rounded-bl-md border border-ink-800/10 bg-foam-100/90 text-ink-800",
                )}
              >
                {msg.role === "assistant" ? (
                  <div className="mb-2">
                    <ConfidenceBadge score={msg.confidenceScore} grounded={msg.grounded} />
                  </div>
                ) : null}
                <p className="whitespace-pre-wrap">{msg.content}</p>
                {msg.role === "assistant" && Array.isArray(msg.citations) ? (
                  <CitationList citations={msg.citations} />
                ) : null}
                {msg.role === "assistant" && msg.retrievalMeta?.evidence?.length ? (
                  <details className="mt-3 border-t border-ink-800/10 pt-2 text-xs text-ink-700/70">
                    <summary className="cursor-pointer font-semibold text-ink-800">
                      Retrieval diagnostics
                    </summary>
                    <ul className="mt-2 space-y-1">
                      {msg.retrievalMeta.evidence.map((e) => (
                        <li key={e.chunkId}>
                          chunk #{e.chunkIndex}
                          {e.pageNumber ? ` p.${e.pageNumber}` : ""} · distance {e.distance} ·
                          relevance {(e.relevance * 100).toFixed(0)}%
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
                {msg.role === "assistant" ? (
                  <div className="mt-3 flex items-center gap-1 border-t border-ink-800/10 pt-2">
                    <span className="mr-1 text-[10px] uppercase tracking-wider text-ink-700/45">
                      Helpful?
                    </span>
                    <button
                      type="button"
                      className={cn(
                        "icon-btn",
                        msg.feedback === "helpful" && "text-tide-600",
                      )}
                      onClick={() => void onFeedback(msg.id, "helpful")}
                      aria-label="Mark helpful"
                      title="Helpful"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "icon-btn",
                        msg.feedback === "not_helpful" && "text-danger",
                      )}
                      onClick={() => void onFeedback(msg.id, "not_helpful")}
                      aria-label="Mark not helpful"
                      title="Not helpful"
                    >
                      <ThumbsDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => void onRegenerate(msg.id)}
                      aria-label="Regenerate answer"
                      title="Regenerate"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn ml-auto"
                      onClick={() => void onBookmark(msg.id)}
                      aria-label="Bookmark answer"
                      title="Bookmark answer"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>
            </motion.div>
          ))}

          {asking && streamingText ? (
            <div className="flex justify-start">
              <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-ink-800/10 bg-foam-100/90 px-4 py-3 text-sm leading-relaxed text-ink-800">
                <p className="whitespace-pre-wrap">
                  {streamingText}
                  <span className="ml-0.5 inline-block h-4 w-1 animate-pulse bg-tide-500 align-middle" />
                </p>
              </div>
            </div>
          ) : null}

          {asking && !streamingText ? (
            <div className="flex items-center gap-2 text-sm text-ink-700/70">
              <Spinner />
              Retrieving grounded evidence…
            </div>
          ) : null}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={onAsk} className="border-t border-ink-800/10 bg-white/50 p-4">
          {error ? (
            <div className="mb-3">
              <ErrorBanner message={error} onDismiss={() => setError("")} />
            </div>
          ) : null}
          <label className="mb-3 flex items-center gap-2 text-xs font-medium text-ink-800">
            <input
              type="checkbox"
              checked={strictMode}
              onChange={(e) => setStrictMode(e.target.checked)}
              className="rounded border-ink-800/30 text-tide-600 focus:ring-tide-400"
            />
            <ShieldCheck className="h-3.5 w-3.5 text-tide-600" />
            Strict mode — refuse answers without strong PDF evidence (anti-hallucination)
          </label>
          <div className="flex gap-2">
            <input
              className="input-field"
              placeholder="Ask a question grounded in this document…"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={asking || document?.status !== "READY"}
            />
            <Button type="submit" disabled={asking || !question.trim() || document?.status !== "READY"}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
