import { useEffect, useState, type FormEvent } from "react";
import { FolderKanban, Plus, Pencil, Trash2, X, FolderPlus } from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { confirmAction, notifyError, notifySuccess } from "../lib/feedback";
import Swal from "sweetalert2";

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
      const message = getErrorMessage(err, "Could not create collection");
      setError(message);
      notifyError(message);
    }
  }

  async function onRename(c: Collection) {
    const result = await Swal.fire({
      title: "Rename collection",
      input: "text",
      inputValue: c.name,
      showCancelButton: true,
      confirmButtonText: "Save",
      cancelButtonText: "Cancel",
      buttonsStyling: false,
      customClass: {
        popup: "dm-swal",
        title: "dm-swal-title",
        confirmButton: "dm-swal-confirm",
        cancelButton: "dm-swal-cancel",
        actions: "dm-swal-actions",
      },
      inputValidator: (value) => (!value?.trim() ? "Name is required" : undefined),
    });
    const next = typeof result.value === "string" ? result.value.trim() : "";
    if (!result.isConfirmed || !next || next === c.name) return;
    try {
      await api.patch(`/collections/${c.id}`, { name: next });
      await load();
    } catch (err) {
      const message = getErrorMessage(err, "Could not rename collection");
      setError(message);
      notifyError(message);
    }
  }

  async function onAdd(collectionId: string) {
    const documentId = addDocId[collectionId];
    if (!documentId) return;
    try {
      await api.post(`/collections/${collectionId}/documents`, { documentId });
      await load();
    } catch (err) {
      const message = getErrorMessage(err, "Could not add document");
      setError(message);
      notifyError(message);
    }
  }

  async function onRemoveDoc(collectionId: string, documentId: string) {
    try {
      await api.delete(`/collections/${collectionId}/documents`, { data: { documentId } });
      await load();
    } catch (err) {
      const message = getErrorMessage(err, "Could not remove document");
      setError(message);
      notifyError(message);
    }
  }

  async function onDelete(id: string) {
    const ok = await confirmAction({
      title: "Delete collection?",
      text: "Documents stay in your library; only the grouping is removed.",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/collections/${id}`);
      await load();
      notifySuccess("Collection deleted.");
    } catch (err) {
      const message = getErrorMessage(err, "Could not delete collection");
      setError(message);
      notifyError(message);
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
          <FolderPlus className="h-4 w-4" />
          Create collection
        </Button>
      </form>

      {collections.length === 0 ? (
        <div className="surface flex flex-col items-center gap-3 px-6 py-14 text-center">
          <FolderKanban className="h-8 w-8 text-tide-600" />
          <p className="text-sm text-ink-700/75">No collections yet. Create one to group documents.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {collections.map((c) => (
            <article
              key={c.id}
              className="surface space-y-3 p-5 transition duration-200 hover:border-tide-500/25"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-700 text-ink-950">{c.name}</h2>
                  {c.description ? (
                    <p className="mt-1 text-xs text-ink-700/70">{c.description}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-ink-700/55">{c._count.documents} documents</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" onClick={() => void onRename(c)} aria-label="Rename">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" onClick={() => void onDelete(c.id)} aria-label="Delete">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <ul className="space-y-1 text-sm text-ink-800">
                {c.documents.map((row) => (
                  <li
                    key={row.document.id}
                    className="flex items-center justify-between gap-2 rounded-lg px-1 py-0.5 transition hover:bg-ink-900/5"
                  >
                    <span>
                      {row.document.title}{" "}
                      <span className="text-xs text-ink-700/50">({row.document.status})</span>
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remove ${row.document.title}`}
                      title="Remove from collection"
                      onClick={() => void onRemoveDoc(c.id, row.document.id)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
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
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
