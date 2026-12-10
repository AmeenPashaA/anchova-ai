import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LayoutDashboard, Pin, Clock3 } from "lucide-react";
import api from "../lib/api";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";

type Dash = {
  stats: Record<string, number>;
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

export function DashboardPage() {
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

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <LayoutDashboard className="h-3.5 w-3.5" />
          Workspace
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-700/75">
          One view of your private document intelligence — pins, health, diligence activity, and
          recent opens.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Documents", stats.documents],
          ["Ready", stats.ready],
          ["Playbook runs", stats.playbookRuns],
          ["Evidence packs", stats.evidencePacks],
          ["Bookmarks", stats.bookmarks],
          ["Compares", stats.compares],
          ["Collections", stats.collections],
          ["Pinned", stats.pinned],
        ].map(([label, value]) => (
          <div key={String(label)} className="surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-700/55">
              {label}
            </p>
            <p className="mt-2 font-display text-3xl font-700 text-ink-950">{value ?? 0}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-700 text-ink-950">
            <Pin className="h-4 w-4 text-tide-600" />
            Pinned
          </h2>
          {(data?.pinned || []).length === 0 ? (
            <p className="text-sm text-ink-700/65">Pin documents from the Library.</p>
          ) : (
            data?.pinned.map((d) => (
              <Link key={d.id} to={`/app/documents/${d.id}`} className="surface block p-4 hover:border-tide-500/30">
                <p className="text-sm font-semibold text-ink-950">{d.title}</p>
                <p className="mt-1 text-xs text-ink-700/60">
                  {d.status}
                  {typeof d.healthScore === "number"
                    ? ` · health ${Math.round(d.healthScore * 100)}%`
                    : ""}
                </p>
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
            <p className="text-sm text-ink-700/65">Open a document chat to track recents.</p>
          ) : (
            data?.recentlyOpened.map((d) => (
              <Link key={d.id} to={`/app/documents/${d.id}`} className="surface block p-4 hover:border-tide-500/30">
                <p className="text-sm font-semibold text-ink-950">{d.title}</p>
              </Link>
            ))
          )}
        </section>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-700 text-ink-950">Activity</h2>
          <Link to="/app/activity" className="text-xs font-semibold text-tide-700 hover:underline">
            View all
          </Link>
        </div>
        {(data?.activity || []).map((ev) => (
          <div key={ev.id} className="surface p-4 text-sm text-ink-800">
            <p>{ev.summary}</p>
            <p className="mt-1 text-xs text-ink-700/55">
              {ev.document?.title ? `${ev.document.title} · ` : ""}
              {new Date(ev.createdAt).toLocaleString()}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
