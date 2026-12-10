import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Trash2, BookmarkX } from "lucide-react";
import api from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";

type BookmarkRow = {
  id: string;
  label: string | null;
  createdAt: string;
  document: { id: string; title: string };
  message: {
    id: string;
    content: string;
    confidenceScore?: number | null;
    grounded?: boolean | null;
  };
};

export function BookmarksPage() {
  const [rows, setRows] = useState<BookmarkRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    const res = await api.get("/bookmarks");
    setRows(res.data.data.bookmarks);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load bookmarks"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onDelete(id: string) {
    try {
      await api.delete(`/bookmarks/${id}`);
      setRows((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete bookmark"));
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
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <Bookmark className="h-3.5 w-3.5" />
          Saved answers
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Bookmarks</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Pin grounded answers you may need in reviews, escalations, or stakeholder updates.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {rows.length === 0 ? (
        <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
          <BookmarkX className="h-7 w-7 text-ink-700/40" />
          <p className="text-sm text-ink-700/75">
            No bookmarks yet. Open a document chat and bookmark an assistant answer.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="surface space-y-3 p-4 transition duration-200 hover:border-tide-500/25"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    to={`/app/documents/${row.document.id}`}
                    className="link-quiet text-sm font-semibold"
                  >
                    {row.document.title}
                  </Link>
                  {row.label ? (
                    <p className="mt-1 text-xs text-ink-700/60">{row.label}</p>
                  ) : null}
                </div>
                <Button variant="ghost" aria-label="Remove bookmark" onClick={() => void onDelete(row.id)}>
                  <Trash2 className="h-4 w-4" />
                  Remove
                </Button>
              </div>
              <p className="text-sm leading-relaxed text-ink-800 line-clamp-6">{row.message.content}</p>
              <p className="text-[11px] text-ink-700/55">
                confidence {Math.round((row.message.confidenceScore ?? 0) * 100)}% ·{" "}
                {row.message.grounded ? "grounded" : "weak"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
