import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Pin,
  Clock3,
  Library,
  Megaphone,
  ClipboardList,
  Search,
  History,
  ArrowRight,
  MoreHorizontal,
  Sparkles,
  FileCheck2,
  Activity,
  ShieldCheck,
  Upload,
} from "lucide-react";
import api from "../lib/api";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { DonutChart, SparkBars, Meter } from "../components/ui/charts";
import { getErrorMessage } from "../lib/errors";
import { useAuth } from "../features/auth/AuthContext";
import { cn } from "../lib/cn";

type Dash = {
  stats: Record<string, number | null>;
  readiness: Array<{ key: string; label: string; value: number; tone: string }>;
  activitySeries: Array<{ date: string; label: string; count: number }>;
  pinned: Array<{ id: string; title: string; status: string; healthScore?: number | null }>;
  recent: Array<{ id: string; title: string; status: string }>;
  recentlyOpened: Array<{ id: string; title: string }>;
  activity: Array<{
    id: string;
    summary: string;
    createdAt: string;
    document?: { id: string; title: string } | null;
  }>;
};

const primaryActions = [
  { to: "/app/library", label: "Library", body: "Upload & chat with PDFs", icon: Library },
  { to: "/app/search", label: "Search", body: "Find passages across the corpus", icon: Search },
  { to: "/app/playbooks", label: "Playbooks", body: "Run diligence questionnaires", icon: ClipboardList },
  { to: "/app/campaigns", label: "Campaigns", body: "Grounded outreach from docs", icon: Megaphone },
] as const;

const secondaryLinks = [
  { to: "/app/compare", label: "Compare" },
  { to: "/app/intelligence", label: "Intelligence" },
  { to: "/app/evidence", label: "Evidence" },
  { to: "/app/collections", label: "Collections" },
  { to: "/app/bookmarks", label: "Bookmarks" },
  { to: "/app/activity", label: "Activity" },
] as const;

const toneColor: Record<string, string> = {
  tide: "var(--dm-tide-500)",
  ember: "var(--dm-ember-500)",
  danger: "var(--dm-danger)",
};

function StatusPill({ status }: { status: string }) {
  const tone =
    status === "READY"
      ? "bg-tide-500/10 text-tide-700"
      : status === "FAILED"
        ? "bg-danger-soft text-danger"
        : "bg-ember-500/10 text-ember-600";
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        tone,
      )}
    >
      {status}
    </span>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Dash | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/dashboard");
        if (!cancelled) setData(res.data.data);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load dashboard"));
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

  const stats = data?.stats || {};
  const firstName = user?.name?.split(/\s+/)[0] || "there";
  const docs = Number(stats.documents ?? 0);
  const ready = Number(stats.ready ?? 0);
  const readinessSlices = (data?.readiness || []).map((s) => ({
    key: s.key,
    label: s.label,
    value: s.value,
    color: toneColor[s.tone] || "var(--dm-tide-500)",
  }));
  const weekTotal = (data?.activitySeries || []).reduce((n, d) => n + d.count, 0);
  const emptyCorpus = docs === 0;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-[1.75rem] border border-ink-800/10 bg-gradient-to-br from-ink-900 via-ink-800 to-tide-700 p-6 text-foam-50 shadow-soft sm:p-8"
      >
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-tide-400/25 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-ember-400/20 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-300">
              <LayoutDashboard className="h-3.5 w-3.5" />
              Workspace
            </p>
            <h1 className="font-display text-3xl font-700 tracking-tight sm:text-4xl lg:text-5xl">
              Hi, {firstName}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-foam-100/75 sm:text-base">
              {emptyCorpus
                ? "Upload your first PDF — DocuMind indexes, embeds, and grounds every answer in your private corpus."
                : "Private RAG ready. Ask, run playbooks, or ship grounded campaigns from documents you own."}
            </p>
            <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to="/app/library"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-foam-50 px-5 py-2.5 text-sm font-semibold text-ink-950 shadow-sm transition duration-200 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tide-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900 active:scale-[0.98] sm:w-auto"
              >
                <Upload className="h-4 w-4 shrink-0 text-ink-950" aria-hidden />
                {emptyCorpus ? "Upload PDF" : "Open library"}
              </Link>
              <Link
                to="/app/search"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-foam-50/40 bg-foam-50/10 px-5 py-2.5 text-sm font-semibold text-foam-50 transition duration-200 hover:border-foam-50/60 hover:bg-foam-50/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tide-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900 active:scale-[0.98] sm:w-auto"
              >
                <Search className="h-4 w-4 shrink-0 text-foam-50" aria-hidden />
                Search corpus
              </Link>
            </div>
          </div>
          <div className="grid w-full grid-cols-3 gap-2 sm:gap-4">
            {[
              { label: "Docs", value: docs, icon: Library },
              { label: "Ready", value: ready, icon: FileCheck2 },
              { label: "Answers", value: Number(stats.answersSampled ?? 0), icon: Sparkles },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="min-w-0 rounded-2xl border border-white/10 bg-white/5 px-2.5 py-3 backdrop-blur sm:px-4"
              >
                <Icon className="mb-2 h-3.5 w-3.5 text-tide-300" />
                <p className="font-display text-xl font-700 tabular-nums sm:text-2xl">{value}</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foam-100/70">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {/* Charts + AI quality */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="surface p-5 sm:p-6 lg:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-tide-600" />
            <h2 className="font-display text-lg font-700 text-ink-950">Corpus readiness</h2>
          </div>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center lg:flex-col">
            <DonutChart
              slices={docs === 0 ? [] : readinessSlices}
              centerValue={docs === 0 ? "0" : `${ready}`}
              centerLabel={docs === 0 ? "docs" : "ready"}
            />
            <ul className="w-full space-y-2 text-sm">
              {(data?.readiness || []).map((s) => (
                <li key={s.key} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-ink-700/80">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: toneColor[s.tone] }}
                    />
                    {s.label}
                  </span>
                  <span className="font-semibold tabular-nums text-ink-950">{s.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="surface p-5 sm:p-6 lg:col-span-1">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-tide-600" />
              <h2 className="font-display text-lg font-700 text-ink-950">7-day activity</h2>
            </div>
            <span className="text-xs font-semibold tabular-nums text-ink-700/55">{weekTotal} events</span>
          </div>
          <SparkBars
            points={(data?.activitySeries || []).map((d) => ({
              label: d.label,
              value: d.count,
            }))}
          />
          <p className="mt-3 text-xs text-ink-700/55">
            Chat, playbooks, uploads, and campaigns across the last week.
          </p>
        </div>

        <div className="surface space-y-5 p-5 sm:p-6 lg:col-span-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-tide-600" />
            <h2 className="font-display text-lg font-700 text-ink-950">Grounding quality</h2>
          </div>
          <Meter
            label="Grounded rate"
            value={typeof stats.groundedRate === "number" ? stats.groundedRate : null}
            hint={
              stats.answersSampled
                ? `From last ${stats.answersSampled} assistant answers`
                : "Ask a document to start measuring"
            }
          />
          <Meter
            label="Avg confidence"
            value={typeof stats.avgConfidence === "number" ? stats.avgConfidence : null}
          />
          <Meter
            label="Avg doc health"
            value={typeof stats.avgHealth === "number" ? stats.avgHealth : null}
            hint="Index + insight completeness"
          />
        </div>
      </section>

      {/* Quick actions */}
      <section className="grid gap-3 sm:grid-cols-2">
        {primaryActions.map(({ to, label, body, icon: Icon }, i) => (
          <motion.div
            key={to}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.35 }}
          >
            <Link to={to} className="surface-interactive group flex items-start gap-3 p-5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tide-500/10 text-tide-700 transition group-hover:bg-tide-500/15">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-700 text-ink-950">{label}</p>
                <p className="mt-0.5 text-sm text-ink-700/65">{body}</p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink-700/30 transition group-hover:translate-x-0.5 group-hover:text-tide-600" />
            </Link>
          </motion.div>
        ))}
      </section>

      <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-semibold text-ink-700/55">
        <span className="inline-flex items-center gap-1 uppercase tracking-[0.14em]">
          <MoreHorizontal className="h-3.5 w-3.5" />
          Also
        </span>
        {secondaryLinks.map((l, i) => (
          <span key={l.to} className="inline-flex items-center gap-3">
            {i > 0 ? <span className="text-ink-700/25">·</span> : null}
            <Link to={l.to} className="link-quiet">
              {l.label}
            </Link>
          </span>
        ))}
      </p>

      {/* KPI strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Playbook runs", stats.playbookRuns, ClipboardList],
          ["Evidence packs", stats.evidencePacks, FileCheck2],
          ["Campaigns", stats.campaigns, Megaphone],
          ["Bookmarks", stats.bookmarks, Pin],
        ].map(([label, value, Icon]) => {
          const I = Icon as typeof Pin;
          return (
            <div
              key={String(label)}
              className="surface flex items-center gap-3 p-4 transition duration-200 hover:border-tide-500/25"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-tide-500/10 text-tide-700">
                <I className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-700/55">
                  {String(label)}
                </p>
                <p className="font-display text-2xl font-700 tabular-nums text-ink-950">
                  {Number(value ?? 0)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-700 text-ink-950">
            <Pin className="h-4 w-4 text-tide-600" />
            Pinned
          </h2>
          {(data?.pinned || []).length === 0 ? (
            <div className="surface flex flex-col items-center gap-2 px-6 py-10 text-center">
              <Pin className="h-6 w-6 text-ink-700/35" />
              <p className="text-sm text-ink-700/65">Pin important PDFs from the Library.</p>
            </div>
          ) : (
            data?.pinned.map((d) => (
              <Link
                key={d.id}
                to={`/app/documents/${d.id}`}
                className="surface-interactive flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-950">{d.title}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <StatusPill status={d.status} />
                    {typeof d.healthScore === "number" ? (
                      <span className="text-xs text-ink-700/60">
                        health {Math.round(d.healthScore * 100)}%
                      </span>
                    ) : null}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-700/25" />
              </Link>
            ))
          )}
        </section>

        <section className="space-y-3">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-700 text-ink-950">
            <Clock3 className="h-4 w-4 text-tide-600" />
            Recently opened
          </h2>
          {(data?.recentlyOpened || []).length === 0 ? (
            <div className="surface flex flex-col items-center gap-2 px-6 py-10 text-center">
              <Clock3 className="h-6 w-6 text-ink-700/35" />
              <p className="text-sm text-ink-700/65">Open a document to see it here.</p>
            </div>
          ) : (
            data?.recentlyOpened.map((d) => (
              <Link
                key={d.id}
                to={`/app/documents/${d.id}`}
                className="surface-interactive flex items-center justify-between gap-3 p-4"
              >
                <p className="truncate text-sm font-semibold text-ink-950">{d.title}</p>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-700/25" />
              </Link>
            ))
          )}
        </section>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-700 text-ink-950">
            <History className="h-4 w-4 text-tide-600" />
            Recent activity
          </h2>
          <Link to="/app/activity" className="link-quiet text-xs font-semibold">
            View all
          </Link>
        </div>
        {(data?.activity || []).length === 0 ? (
          <div className="surface px-6 py-10 text-center text-sm text-ink-700/65">
            Chat, playbooks, and campaigns will show up here as you work.
          </div>
        ) : (
          <div className="surface overflow-hidden p-0">
            {(data?.activity || []).slice(0, 6).map((ev, i) => (
              <div
                key={ev.id}
                className={cn(
                  "flex items-start gap-3 px-4 py-3.5 transition hover:bg-white/50 sm:px-5",
                  i > 0 && "border-t border-ink-800/10",
                )}
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tide-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ink-800">{ev.summary}</p>
                  <p className="mt-1 text-xs text-ink-700/55">
                    {ev.document?.title ? `${ev.document.title} · ` : ""}
                    {new Date(ev.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
