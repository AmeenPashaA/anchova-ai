import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock } from "lucide-react";
import api from "../lib/api";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";

type Deadline = {
  documentId: string;
  documentTitle: string;
  label: string;
  dateHint?: string;
};

export function DeadlinesPage() {
  const [items, setItems] = useState<Deadline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/deadlines");
        if (!cancelled) setItems(res.data.data.deadlines);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load deadlines"));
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
          <CalendarClock className="h-3.5 w-3.5" />
          Deadline radar
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Deadlines</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Aggregated from structured insights across your READY documents — the dates ops and legal
          ask about without re-reading every PDF.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {items.length === 0 ? (
        <div className="surface p-8 text-sm text-ink-700/75">
          No deadlines extracted yet. Upload documents and regenerate insights from chat.
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item, i) => (
            <li key={`${item.documentId}-${i}`} className="surface p-4">
              <p className="text-sm font-semibold text-ink-950">{item.label}</p>
              {item.dateHint ? (
                <p className="mt-1 text-xs font-medium text-ember-500">{item.dateHint}</p>
              ) : null}
              <Link
                to={`/app/documents/${item.documentId}`}
                className="mt-2 inline-block text-xs font-semibold text-tide-700 hover:underline"
              >
                {item.documentTitle}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
