import { useEffect, useState, type FormEvent } from "react";
import { FolderKanban } from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";

type Collection = {
  id: string;
  name: string;
  description?: string | null;
  documents: Array<{ document: { id: string; title: string; status: string } }>;
  _count: { documents: number };
};

export function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [addDocId, setAddDocId] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    const [c, d] = await Promise.all([api.get("/collections"), api.get("/documents")]);
    setCollections(c.data.data.collections);
    setDocuments(d.data.data.documents);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load collections"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post("/collections", { name, description: description || undefined });
      setName("");
      setDescription("");
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not create collection"));
    }
  }

  async function onAdd(collectionId: string) {
    const documentId = addDocId[collectionId];
    if (!documentId) return;
    try {
      await api.post(`/collections/${collectionId}/documents`, { documentId });
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not add document"));
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this collection?")) return;
    try {
      await api.delete(`/collections/${id}`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete collection"));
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
          <FolderKanban className="h-3.5 w-3.5" />
          Organize corpus
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Collections</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Group contracts by vendor, region, or deal — then scope semantic search to a collection.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <form onSubmit={onCreate} className="surface space-y-3 p-6">
        <input
          className="input-field"
          placeholder="Collection name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className="input-field"
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button type="submit" disabled={!name.trim()}>
          Create collection
        </Button>
      </form>

      <div className="space-y-4">
        {collections.map((c) => (
          <article key={c.id} className="surface space-y-3 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-700 text-ink-950">{c.name}</h2>
                {c.description ? (
                  <p className="mt-1 text-xs text-ink-700/70">{c.description}</p>
                ) : null}
                <p className="mt-1 text-xs text-ink-700/55">{c._count.documents} documents</p>
              </div>
              <Button variant="ghost" onClick={() => void onDelete(c.id)}>
                Delete
              </Button>
            </div>
            <ul className="space-y-1 text-sm text-ink-800">
              {c.documents.map((row) => (
                <li key={row.document.id}>
                  {row.document.title}{" "}
                  <span className="text-xs text-ink-700/50">({row.document.status})</span>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <select
                className="input-field"
                value={addDocId[c.id] || ""}
                onChange={(e) => setAddDocId((prev) => ({ ...prev, [c.id]: e.target.value }))}
              >
                <option value="">Add document…</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
              <Button onClick={() => void onAdd(c.id)} disabled={!addDocId[c.id]}>
                Add
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
