import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Send, BookOpen } from "lucide-react";
import api, { type ChatMessage, type Citation, type DocumentItem } from "../lib/api";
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
        Sources
      </p>
      {citations.map((c, idx) => (
        <div
          key={c.chunkId}
          className="rounded-xl border border-ink-800/8 bg-white/70 px-3 py-2 text-xs leading-relaxed text-ink-700/80"
        >
          <span className="font-semibold text-tide-700">
            Source {idx + 1}
            {c.pageNumber ? ` · p.${c.pageNumber}` : ""}
          </span>
          <p className="mt-1">{c.excerpt}</p>
        </div>
      ))}
    </div>
  );
}

export function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const [document, setDocument] = useState<DocumentItem | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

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
    };
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, asking]);

  async function onAsk(e: FormEvent) {
    e.preventDefault();
    if (!id || !question.trim() || asking) return;
    const q = question.trim();
    setQuestion("");
    setAsking(true);
    setError("");
    try {
      const res = await api.post(`/documents/${id}/chat`, { question: q });
      setMessages((prev) => [
        ...prev,
        res.data.data.userMessage,
        res.data.data.assistantMessage,
      ]);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to get answer"));
      setQuestion(q);
    } finally {
      setAsking(false);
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
            Ask anything grounded in this PDF
          </p>
        </div>
      </div>

      <div className="surface flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {messages.length === 0 && !asking ? (
            <div className="grid h-full min-h-[240px] place-items-center text-center">
              <div>
                <p className="font-display text-xl font-700 text-ink-950">Start the conversation</p>
                <p className="mt-2 text-sm text-ink-700/65">
                  Try: “Summarize the key obligations in section 2.”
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
                <p className="whitespace-pre-wrap">{msg.content}</p>
                {msg.role === "assistant" && Array.isArray(msg.citations) ? (
                  <CitationList citations={msg.citations} />
                ) : null}
              </div>
            </motion.div>
          ))}

          {asking ? (
            <div className="flex items-center gap-2 text-sm text-ink-700/70">
              <Spinner />
              Retrieving sources and drafting answer…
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
          <div className="flex gap-2">
            <input
              className="input-field"
              placeholder="Ask a question about this document…"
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
