import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Search, BookmarkPlus, X, SearchX } from "lucide-react";
import api from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { cn } from "../lib/cn";

type Hit = {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  chunkIndex: number;
  pageNumber: number | null;
  excerpt: string;
  relevance: number;
  mode?: string;
};

type Collection = { id: string; name: string };
type Saved = { id: string; query: string; mode: string };

export function SearchPage() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"semantic" | "keyword">("semantic");
  const [collectionId, setCollectionId] = useState("");
  const [collections, setCollections] = useState<Collection[]>([]);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [hits, setHits] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    void Promise.all([api.get("/collections"), api.get("/saved-searches")])
      .then(([c, s]) => {
        setCollections(c.data.data.collections);
        setSaved(s.data.data.searches);
      })
      .catch(() => undefined);
  }, []);

  async function runSearch(q: string, m: "semantic" | "keyword") {
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/search", {
        query: q.trim(),
        topK: 8,
        mode: m,
        collectionId: collectionId || undefined,
      });
      setHits(res.data.data.hits);
      setSearched(true);
    } catch (err) {
      setError(getErrorMessage(err, "Search failed"));
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    await runSearch(query, mode);
  }

  async function onSave() {
    if (!query.trim()) return;
    try {
      const res = await api.post("/saved-searches", { query: query.trim(), mode });
      setSaved((prev) => [res.data.data.search, ...prev]);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save search"));
    }
  }

  async function onDeleteSaved(id: string) {
    try {
      await api.delete(`/saved-searches/${id}`);
      setSaved((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete saved search"));
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <Search className="h-3.5 w-3.5" />
          Corpus retrieval
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">
          Library search
        </h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Semantic RAG search or keyword scan — optionally scoped to a collection.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <div className="flex gap-2">
          <input
            className="input-field"
            placeholder="e.g. refund window for enterprise…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Button type="submit" disabled={busy || !query.trim()}>
            {busy ? <Spinner className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            Search
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="flex gap-2">
            <button
              type="button"
              className={cn("chip", mode === "semantic" && "chip-active")}
              onClick={() => setMode("semantic")}
            >
              Semantic
            </button>
            <button
              type="button"
              className={cn("chip", mode === "keyword" && "chip-active")}
              onClick={() => setMode("keyword")}
            >
              Keyword
            </button>
          </div>
          <select
            className="input-field max-w-xs"
            value={collectionId}
            onChange={(e) => setCollectionId(e.target.value)}
          >
            <option value="">All documents</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Button type="button" variant="ghost" onClick={() => void onSave()} disabled={!query.trim()}>
            <BookmarkPlus className="h-4 w-4" />
            Save search
          </Button>
        </div>
      </form>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {saved.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {saved.slice(0, 8).map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1 rounded-xl border border-ink-800/10 bg-white/70 pl-3 pr-1 py-1 text-xs"
            >
              <button
                type="button"
                className="max-w-[12rem] truncate text-left transition hover:text-tide-700"
                onClick={() => {
                  setQuery(s.query);
                  setMode(s.mode === "keyword" ? "keyword" : "semantic");
                  void runSearch(s.query, s.mode === "keyword" ? "keyword" : "semantic");
                }}
              >
                {s.query}
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Delete saved search"
                title="Delete saved search"
                onClick={() => void onDeleteSaved(s.id)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {searched && hits.length === 0 ? (
        <div className="surface flex flex-col items-center gap-2 px-6 py-12 text-center">
          <SearchX className="h-7 w-7 text-ink-700/40" />
          <p className="text-sm text-ink-700/70">No matches. Try another phrase or mode.</p>
        </div>
      ) : null}

      <div className="space-y-3">
        {hits.map((hit) => (
          <article
            key={hit.chunkId}
            className="surface space-y-2 p-4 transition duration-200 hover:border-tide-500/25"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                to={`/app/documents/${hit.documentId}`}
                className="link-quiet font-semibold"
              >
                {hit.documentTitle}
              </Link>
              {hit.pageNumber ? <span className="text-ink-700/55">p.{hit.pageNumber}</span> : null}
              <span className="ml-auto text-ink-700/55">
                {hit.mode || mode} · relevance {(hit.relevance * 100).toFixed(0)}%
              </span>
            </div>
            <p className="text-sm leading-relaxed text-ink-800">{hit.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
