import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Radar } from "lucide-react";
import api from "../lib/api";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { DonutChart } from "../components/ui/charts";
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
          diligence context open AI chats cannot keep private or proven.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {hub ? (
        <div className="surface flex flex-col items-center gap-6 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <DonutChart
            size={128}
            thickness={14}
            slices={[
              {
                key: "deadlines",
                label: "Deadlines",
                value: hub.deadlines.length,
                color: "var(--av-tide-500)",
              },
              {
                key: "obligations",
                label: "Obligations",
                value: hub.obligations.length,
                color: "var(--av-tide-300)",
              },
              {
                key: "risks",
                label: "Risks",
                value: hub.risks.length,
                color: "var(--av-ember-500)",
              },
              {
                key: "parties",
                label: "Parties",
                value: hub.parties.length,
                color: "var(--av-ink-700)",
              },
              {
                key: "flags",
                label: "Red flags",
                value: hub.redFlags.length,
                color: "var(--av-danger)",
              },
            ]}
            centerValue={String(
              hub.deadlines.length +
                hub.obligations.length +
                hub.risks.length +
                hub.parties.length +
                hub.redFlags.length,
            )}
            centerLabel="signals"
          />
          <ul className="grid w-full flex-1 grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            {[
              ["Deadlines", hub.deadlines.length, "var(--av-tide-500)"],
              ["Obligations", hub.obligations.length, "var(--av-tide-300)"],
              ["Risks", hub.risks.length, "var(--av-ember-500)"],
              ["Parties", hub.parties.length, "var(--av-ink-700)"],
              ["Red flags", hub.redFlags.length, "var(--av-danger)"],
            ].map(([label, count, color]) => (
              <li
                key={String(label)}
                className="flex items-center justify-between gap-2 rounded-xl bg-white/50 px-3 py-2"
              >
                <span className="inline-flex items-center gap-2 text-ink-700/80">
                  <span className="h-2 w-2 rounded-full" style={{ background: String(color) }} />
                  {label}
                </span>
                <span className="font-display font-700 tabular-nums text-ink-950">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn("chip", tab === t && "chip-active")}
          >
            {t === "redFlags" ? "Red flags" : t}
            {hub ? (
              <span className="tabular-nums opacity-70">
                ·{" "}
                {t === "deadlines"
                  ? hub.deadlines.length
                  : t === "obligations"
                    ? hub.obligations.length
                    : t === "risks"
                      ? hub.risks.length
                      : t === "parties"
                        ? hub.parties.length
                        : hub.redFlags.length}
              </span>
            ) : null}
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
        <li
          key={item.key}
          className="surface p-4 transition duration-200 hover:border-tide-500/25"
        >
          <p className="text-sm font-semibold text-ink-950">{item.title}</p>
          {item.meta ? <p className="mt-1 text-xs text-ink-700/70">{item.meta}</p> : null}
          <Link
            to={`/app/documents/${item.docId}`}
            className="link-quiet mt-2 inline-block text-xs font-semibold"
          >
            {item.docTitle}
          </Link>
        </li>
      ))}
    </ul>
  );
}
