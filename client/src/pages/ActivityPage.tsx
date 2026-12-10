import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { History } from "lucide-react";
import api from "../lib/api";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { cn } from "../lib/cn";

export function ActivityPage() {
  const [tab, setTab] = useState<"events" | "questions">("events");
  const [events, setEvents] = useState<
    Array<{
      id: string;
      summary: string;
      type: string;
      createdAt: string;
      document?: { id: string; title: string } | null;
    }>
  >([]);
  const [questions, setQuestions] = useState<
    Array<{
      id: string;
      content: string;
      createdAt: string;
      document: { id: string; title: string };
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [a, q] = await Promise.all([
          api.get("/activity"),
          api.get("/activity/questions"),
        ]);
        if (cancelled) return;
        setEvents(a.data.data.events);
        setQuestions(q.data.data.questions);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load activity"));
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
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <History className="h-3.5 w-3.5" />
          Audit trail
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Activity</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Workspace events and recent questions across your private corpus.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <div className="flex gap-2">
        {(["events", "questions"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider",
              tab === t ? "bg-ink-900 text-foam-50" : "border border-ink-800/10 bg-white/70",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "events" ? (
        <ul className="space-y-3">
          {events.map((ev) => (
            <li key={ev.id} className="surface p-4">
              <p className="text-sm text-ink-900">{ev.summary}</p>
              <p className="mt-1 text-xs text-ink-700/55">
                {ev.type}
                {ev.document ? (
                  <>
                    {" · "}
                    <Link
                      to={`/app/documents/${ev.document.id}`}
                      className="font-semibold text-tide-700 hover:underline"
                    >
                      {ev.document.title}
                    </Link>
                  </>
                ) : null}
                {" · "}
                {new Date(ev.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="space-y-3">
          {questions.map((q) => (
            <li key={q.id} className="surface p-4">
              <p className="text-sm text-ink-900">{q.content}</p>
              <Link
                to={`/app/documents/${q.document.id}`}
                className="mt-2 inline-block text-xs font-semibold text-tide-700 hover:underline"
              >
                {q.document.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
