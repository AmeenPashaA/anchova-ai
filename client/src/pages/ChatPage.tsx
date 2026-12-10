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
} from "lucide-react";
import api, {
  streamChat,
  type AnswerFeedback,
  type ChatMessage,
  type Citation,
  type DocumentItem,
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
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const suggestions = useMemo(() => suggestionsOf(document), [document]);
  const structured = useMemo(() => asStructured(document), [document]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const [docRes, msgRes] = await Promise.all([
          api.get(`/documents/${id}`),
          api.get(`/documents/${id}/messages`),
        ]);
        if (cancelled) return;
        setDocument(docRes.data.data.document);
        setMessages(msgRes.data.data.messages);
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
            to="/app"
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-700/70 hover:text-ink-900"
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

      {suggestions.length > 0 && messages.length === 0 ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {suggestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={asking || document?.status !== "READY"}
              onClick={() => void ask(q)}
              className="rounded-xl border border-ink-800/10 bg-white/70 px-3 py-2 text-left text-xs font-medium text-ink-800 transition hover:border-tide-500/40 hover:bg-white disabled:opacity-50"
            >
              {q}
            </button>
          ))}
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
                        "rounded-lg p-1.5 transition hover:bg-ink-900/5",
                        msg.feedback === "helpful" && "text-tide-600",
                      )}
                      onClick={() => void onFeedback(msg.id, "helpful")}
                      aria-label="Mark helpful"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "rounded-lg p-1.5 transition hover:bg-ink-900/5",
                        msg.feedback === "not_helpful" && "text-danger",
                      )}
                      onClick={() => void onFeedback(msg.id, "not_helpful")}
                      aria-label="Mark not helpful"
                    >
                      <ThumbsDown className="h-3.5 w-3.5" />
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
