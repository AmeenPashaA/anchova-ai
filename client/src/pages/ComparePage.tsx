import { useEffect, useState, type FormEvent } from "react";
import { GitCompareArrows, ShieldCheck } from "lucide-react";
import api, { type CompareExchange, type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { cn } from "../lib/cn";

export function ComparePage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [history, setHistory] = useState<CompareExchange[]>([]);
  const [documentAId, setDocumentAId] = useState("");
  const [documentBId, setDocumentBId] = useState("");
  const [question, setQuestion] = useState("");
  const [strictMode, setStrictMode] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [latest, setLatest] = useState<CompareExchange | null>(null);
  const [templates, setTemplates] = useState<Array<{ key: string; label: string; question: string }>>(
    [],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [docsRes, histRes, tplRes] = await Promise.all([
          api.get("/documents"),
          api.get("/compare"),
          api.get("/compare/templates"),
        ]);
        if (cancelled) return;
        const ready = (docsRes.data.data.documents as DocumentItem[]).filter(
          (d) => d.status === "READY",
        );
        setDocuments(ready);
        setHistory(histRes.data.data.exchanges);
        setTemplates(tplRes.data.data.templates);
        if (ready[0]) setDocumentAId(ready[0].id);
        if (ready[1]) setDocumentBId(ready[1].id);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load compare workspace"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/compare", {
        documentAId,
        documentBId,
        question,
        strictMode,
      });
      const exchange = res.data.data.exchange as CompareExchange;
      setLatest(exchange);
      setHistory((prev) => [exchange, ...prev]);
      setQuestion("");
    } catch (err) {
      setError(getErrorMessage(err, "Compare failed"));
    } finally {
      setBusy(false);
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
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <GitCompareArrows className="h-3.5 w-3.5" />
          Policy / version compare
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Compare</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-700/75">
          Ask one question across two private PDFs. DocuMind retrieves evidence from each corpus
          and explains agreements vs differences with citations — something generic chatbots
          can&apos;t do safely on your internal files.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {documents.length < 2 ? (
        <div className="surface p-8 text-sm text-ink-700/75">
          Upload and index at least two READY documents in the Library before comparing.
        </div>
      ) : (
        <form onSubmit={onSubmit} className="surface space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
                Document A
              </span>
              <select
                className="input-field"
                value={documentAId}
                onChange={(e) => setDocumentAId(e.target.value)}
              >
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
                Document B
              </span>
              <select
                className="input-field"
                value={documentBId}
                onChange={(e) => setDocumentBId(e.target.value)}
              >
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {templates.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {templates.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className="rounded-xl border border-ink-800/10 bg-white/70 px-3 py-1.5 text-xs font-medium"
                  onClick={() => setQuestion(t.question)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          ) : null}
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
              Question
            </span>
            <input
              className="input-field"
              placeholder="e.g. How do refund windows differ between these policies?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              required
              minLength={3}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-800">
            <input
              type="checkbox"
              checked={strictMode}
              onChange={(e) => setStrictMode(e.target.checked)}
              className="rounded border-ink-800/30 text-tide-600 focus:ring-tide-400"
            />
            <ShieldCheck className="h-4 w-4 text-tide-600" />
            Strict grounding (refuse weak matches)
          </label>
          <Button type="submit" disabled={busy || !question.trim()}>
            {busy ? "Comparing…" : "Compare with RAG"}
          </Button>
        </form>
      )}

      {latest ? (
        <article className="surface space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg bg-ink-900 px-2.5 py-1 font-semibold text-foam-50">
              {latest.documentA.title}
            </span>
            <span className="text-ink-700/50">vs</span>
            <span className="rounded-lg bg-tide-600 px-2.5 py-1 font-semibold text-foam-50">
              {latest.documentB.title}
            </span>
            <span
              className={cn(
                "ml-auto rounded-lg px-2.5 py-1 font-semibold uppercase tracking-wider",
                (latest.confidenceScore ?? 0) >= 0.7
                  ? "bg-success-soft text-success"
                  : (latest.confidenceScore ?? 0) >= 0.4
                    ? "bg-warning-soft text-warning"
                    : "bg-danger-soft text-danger",
              )}
            >
              Confidence {Math.round((latest.confidenceScore ?? 0) * 100)}%
            </span>
          </div>
          <p className="text-sm font-semibold text-ink-900">Q: {latest.question}</p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-800">{latest.answer}</p>
          {Array.isArray(latest.citations) && latest.citations.length > 0 ? (
            <div className="space-y-2 border-t border-ink-800/10 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-700/55">
                Evidence
              </p>
              {latest.citations.slice(0, 6).map((c) => (
                <div
                  key={`${c.documentId}-${c.chunkId}`}
                  className="rounded-xl border border-ink-800/8 bg-white/70 px-3 py-2 text-xs text-ink-700/80"
                >
                  <span className="font-semibold text-tide-700">
                    {c.documentTitle || "Doc"}
                    {c.pageNumber ? ` · p.${c.pageNumber}` : ""}
                    {typeof c.relevance === "number"
                      ? ` · relevance ${(c.relevance * 100).toFixed(0)}%`
                      : ""}
                  </span>
                  <p className="mt-1">{c.excerpt}</p>
                </div>
              ))}
            </div>
          ) : null}
        </article>
      ) : null}

      {history.length > 0 ? (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-700 text-ink-950">Recent compares</h2>
          {history.slice(0, 8).map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setLatest(row)}
              className="surface block w-full p-4 text-left transition hover:border-tide-500/30"
            >
              <p className="text-sm font-semibold text-ink-900">{row.question}</p>
              <p className="mt-1 text-xs text-ink-700/60">
                {row.documentA.title} vs {row.documentB.title}
              </p>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
