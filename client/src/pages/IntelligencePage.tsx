import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Radar } from "lucide-react";
import api from "../lib/api";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { cn } from "../lib/cn";

type Hub = {
  parties: Array<{ name: string; documentId: string; documentTitle: string }>;
  obligations: Array<{ text: string; documentId: string; documentTitle: string }>;
  risks: Array<{ text: string; documentId: string; documentTitle: string }>;
  deadlines: Array<{
    label: string;
    dateHint?: string;
    documentId: string;
    documentTitle: string;
  }>;
  redFlags: Array<{
    severity: string;
    title: string;
    detail: string;
    documentId: string;
    documentTitle: string;
  }>;
};

const tabs = ["deadlines", "obligations", "risks", "parties", "redFlags"] as const;

export function IntelligencePage() {
  const [hub, setHub] = useState<Hub | null>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]>("deadlines");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/hubs/intelligence");
        if (!cancelled) setHub(res.data.data);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load intelligence hub"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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
          <Radar className="h-3.5 w-3.5" />
          Cross-document radar
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Intelligence</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Parties, obligations, risks, deadlines, and red flags aggregated from your READY PDFs —
          diligence context ChatGPT cannot keep private or proven.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider",
              tab === t
                ? "bg-ink-900 text-foam-50"
                : "border border-ink-800/10 bg-white/70 text-ink-700",
            )}
          >
            {t === "redFlags" ? "Red flags" : t}
          </button>
        ))}
      </div>

      {!hub ? null : tab === "deadlines" ? (
        <List
          empty="No deadlines yet — regenerate insights on documents."
          items={hub.deadlines.map((d, i) => ({
            key: `${d.documentId}-${i}`,
            title: d.label,
            meta: d.dateHint,
            docId: d.documentId,
            docTitle: d.documentTitle,
          }))}
        />
      ) : tab === "obligations" ? (
        <List
          empty="No obligations extracted yet."
          items={hub.obligations.map((d, i) => ({
            key: `${d.documentId}-${i}`,
            title: d.text,
            docId: d.documentId,
            docTitle: d.documentTitle,
          }))}
        />
      ) : tab === "risks" ? (
        <List
          empty="No risks extracted yet."
          items={hub.risks.map((d, i) => ({
            key: `${d.documentId}-${i}`,
            title: d.text,
            docId: d.documentId,
            docTitle: d.documentTitle,
          }))}
        />
      ) : tab === "parties" ? (
        <List
          empty="No parties extracted yet."
          items={hub.parties.map((d, i) => ({
            key: `${d.documentId}-${i}`,
            title: d.name,
            docId: d.documentId,
            docTitle: d.documentTitle,
          }))}
        />
      ) : (
        <List
          empty="Run a red-flag scan from a document chat."
          items={hub.redFlags.map((d, i) => ({
            key: `${d.documentId}-${i}`,
            title: `[${d.severity}] ${d.title}`,
            meta: d.detail,
            docId: d.documentId,
            docTitle: d.documentTitle,
          }))}
        />
      )}
    </div>
  );
}

function List({
  items,
  empty,
}: {
  empty: string;
  items: Array<{ key: string; title: string; meta?: string; docId: string; docTitle: string }>;
}) {
  if (!items.length) return <div className="surface p-8 text-sm text-ink-700/75">{empty}</div>;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.key} className="surface p-4">
          <p className="text-sm font-semibold text-ink-950">{item.title}</p>
          {item.meta ? <p className="mt-1 text-xs text-ink-700/70">{item.meta}</p> : null}
          <Link
            to={`/app/documents/${item.docId}`}
            className="mt-2 inline-block text-xs font-semibold text-tide-700 hover:underline"
          >
            {item.docTitle}
          </Link>
        </li>
      ))}
    </ul>
  );
}
