import { useEffect, useState, type FormEvent } from "react";
import { FileStack, Download, Trash2, PackagePlus, Inbox } from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { confirmAction, notifyError, notifySuccess } from "../lib/feedback";

type Pack = {
  id: string;
  title: string;
  createdAt: string;
  payload: unknown;
  document: { id: string; title: string };
};

export function EvidencePage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [latest, setLatest] = useState<Pack | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [docs, list] = await Promise.all([
          api.get("/documents"),
          api.get("/evidence-packs"),
        ]);
        if (cancelled) return;
        const ready = (docs.data.data.documents as DocumentItem[]).filter((d) => d.status === "READY");
        setDocuments(ready);
        setPacks(list.data.data.packs);
        if (ready[0]) setDocumentId(ready[0].id);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load evidence packs"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/evidence-packs", {
        documentId,
        title: title.trim() || undefined,
      });
      const pack = res.data.data.pack as Pack;
      setLatest(pack);
      setPacks((prev) => [pack, ...prev]);
      setTitle("");
      notifySuccess("Evidence pack built.");
    } catch (err) {
      const message = getErrorMessage(err, "Could not build evidence pack");
      setError(message);
      notifyError(message);
    } finally {
      setBusy(false);
    }
  }

  async function onSelectPack(id: string) {
    try {
      const res = await api.get(`/evidence-packs/${id}`);
      setLatest(res.data.data.pack);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load evidence pack"));
    }
  }

  async function onDelete(id: string) {
    const ok = await confirmAction({
      title: "Delete evidence pack?",
      text: "The downloadable audit JSON for this pack will be removed.",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/evidence-packs/${id}`);
      setPacks((prev) => prev.filter((p) => p.id !== id));
      if (latest?.id === id) setLatest(null);
      notifySuccess("Evidence pack deleted.");
    } catch (err) {
      const message = getErrorMessage(err, "Could not delete evidence pack");
      setError(message);
      notifyError(message);
    }
  }

  function downloadPack(pack: Pack) {
    const blob = new Blob([JSON.stringify(pack.payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${pack.title.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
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
          <FileStack className="h-3.5 w-3.5" />
          Audit-ready export
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Evidence packs</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Bundle summary, structured insights, glossary, sensitivity, and grounded answers into a
          downloadable JSON pack for reviews — something open chatbots do not produce from your
          private files.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {documents.length === 0 ? (
        <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
          <Inbox className="h-7 w-7 text-ink-700/40" />
          <p className="text-sm text-ink-700/75">
            Upload and chat with a READY document first so there is evidence to pack.
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="surface space-y-4 p-6">
          <label className="block space-y-1.5 text-sm">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
              Document
            </span>
            <select
              className="input-field"
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
              Pack title (optional)
            </span>
            <input
              className="input-field"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Q2 vendor review pack"
            />
          </label>
          <Button type="submit" disabled={busy || !documentId}>
            {busy ? <Spinner className="h-4 w-4" /> : <PackagePlus className="h-4 w-4" />}
            {busy ? "Building…" : "Build evidence pack"}
          </Button>
        </form>
      )}

      {latest ? (
        <div className="surface flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-semibold text-ink-950">{latest.title}</p>
            <p className="text-xs text-ink-700/60">{latest.document.title}</p>
          </div>
          <div className="flex items-center gap-1">
            <Button onClick={() => downloadPack(latest)}>
              <Download className="h-4 w-4" />
              Download JSON
            </Button>
            <Button variant="ghost" aria-label="Delete pack" onClick={() => void onDelete(latest.id)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {packs.length > 0 ? (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-700 text-ink-950">Recent packs</h2>
          {packs.map((pack) => (
            <div
              key={pack.id}
              className="surface flex items-center justify-between gap-3 p-4 transition duration-200 hover:border-tide-500/25"
            >
              <button
                type="button"
                className="min-w-0 flex-1 text-left transition hover:text-tide-700"
                onClick={() => void onSelectPack(pack.id)}
              >
                <p className="text-sm font-semibold text-ink-900">{pack.title}</p>
                <p className="text-xs text-ink-700/60">{pack.document.title}</p>
              </button>
              <div className="flex items-center gap-1">
                <Button variant="ghost" onClick={() => downloadPack(pack)}>
                  <Download className="h-4 w-4" />
                  Download
                </Button>
                <Button variant="ghost" aria-label="Delete pack" onClick={() => void onDelete(pack.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
