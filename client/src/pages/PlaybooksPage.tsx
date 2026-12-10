import { useEffect, useState, type FormEvent } from "react";
import { ClipboardList, Plus, Play, Trash2, FileWarning } from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { confirmAction, notifyError, notifySuccess } from "../lib/feedback";

type Playbook = {
  key: string;
  title: string;
  role: string;
  description: string;
  questions: string[];
};

type PlaybookRun = {
  id: string;
  title: string;
  playbookKey: string;
  summary: string | null;
  results: Array<{
    question: string;
    answer: string;
    confidenceScore?: number;
    grounded?: boolean;
  }>;
  createdAt: string;
  document: { id: string; title: string };
};

type CustomPlaybook = {
  id: string;
  title: string;
  description?: string | null;
  questions: string[];
};

export function PlaybooksPage() {
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [custom, setCustom] = useState<CustomPlaybook[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [runs, setRuns] = useState<PlaybookRun[]>([]);
  const [documentId, setDocumentId] = useState("");
  const [playbookKey, setPlaybookKey] = useState("");
  const [customId, setCustomId] = useState("");
  const [strictMode, setStrictMode] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [latest, setLatest] = useState<PlaybookRun | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [customQuestions, setCustomQuestions] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [pb, docs, hist, customRes] = await Promise.all([
          api.get("/playbooks"),
          api.get("/documents"),
          api.get("/playbooks/runs"),
          api.get("/custom-playbooks"),
        ]);
        if (cancelled) return;
        const catalog = pb.data.data.playbooks as Playbook[];
        const ready = (docs.data.data.documents as DocumentItem[]).filter((d) => d.status === "READY");
        setPlaybooks(catalog);
        setDocuments(ready);
        setRuns(hist.data.data.runs);
        setCustom(customRes.data.data.playbooks);
        if (catalog[0]) setPlaybookKey(catalog[0].key);
        if (ready[0]) setDocumentId(ready[0].id);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load playbooks"));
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
      const res = customId
        ? await api.post(`/custom-playbooks/${customId}/run`, { documentId, strictMode })
        : await api.post("/playbooks/run", { documentId, playbookKey, strictMode });
      const run = res.data.data.run as PlaybookRun;
      setLatest(run);
      setRuns((prev) => [run, ...prev]);
    } catch (err) {
      setError(getErrorMessage(err, "Playbook run failed"));
    } finally {
      setBusy(false);
    }
  }

  async function onCreateCustom(e: FormEvent) {
    e.preventDefault();
    const questions = customQuestions
      .split("\n")
      .map((q) => q.trim())
      .filter(Boolean);
    if (!customTitle.trim() || questions.length === 0) return;
    try {
      const res = await api.post("/custom-playbooks", {
        title: customTitle.trim(),
        questions,
      });
      setCustom((prev) => [res.data.data.playbook, ...prev]);
      setCustomTitle("");
      setCustomQuestions("");
    } catch (err) {
      setError(getErrorMessage(err, "Could not create custom playbook"));
    }
  }

  async function onDeleteCustom(id: string) {
    const ok = await confirmAction({
      title: "Delete custom playbook?",
      text: "Past runs stay in history; this questionnaire definition is removed.",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/custom-playbooks/${id}`);
      setCustom((prev) => prev.filter((p) => p.id !== id));
      if (customId === id) setCustomId("");
      notifySuccess("Custom playbook deleted.");
    } catch (err) {
      const message = getErrorMessage(err, "Could not delete custom playbook");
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
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <ClipboardList className="h-3.5 w-3.5" />
          Role questionnaires
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Playbooks</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-700/75">
          Run Legal / HR / Finance / Security checklists against a private PDF with grounded RAG
          answers — structured diligence other open agents can&apos;t prove from your corpus.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <div className="grid gap-4 sm:grid-cols-2">
        {playbooks.map((pb) => (
          <button
            key={pb.key}
            type="button"
            onClick={() => {
              setPlaybookKey(pb.key);
              setCustomId("");
            }}
            className={`surface-interactive p-4 text-left ${
              !customId && playbookKey === pb.key ? "border-tide-500/50 ring-1 ring-tide-500/20" : ""
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-tide-700">
              {pb.role}
            </p>
            <h2 className="mt-1 font-display text-xl font-700 text-ink-950">{pb.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-700/75">{pb.description}</p>
            <p className="mt-2 text-[11px] text-ink-700/50">{pb.questions.length} questions</p>
          </button>
        ))}
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-700 text-ink-950">Custom playbooks</h2>
        <form onSubmit={onCreateCustom} className="surface space-y-3 p-5">
          <input
            className="input-field"
            placeholder="Playbook title"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
          />
          <textarea
            className="input-field min-h-28"
            placeholder="One question per line"
            value={customQuestions}
            onChange={(e) => setCustomQuestions(e.target.value)}
          />
          <Button type="submit">
            <Plus className="h-4 w-4" />
            Save custom playbook
          </Button>
        </form>
        <div className="grid gap-3 sm:grid-cols-2">
          {custom.map((pb) => (
            <div
              key={pb.id}
              className={`surface-interactive flex items-start gap-2 p-4 ${customId === pb.id ? "border-tide-500/50 ring-1 ring-tide-500/20" : ""}`}
            >
              <button
                type="button"
                onClick={() => setCustomId(pb.id)}
                className="min-w-0 flex-1 text-left"
              >
                <h3 className="font-display text-lg font-700 text-ink-950">{pb.title}</h3>
                <p className="mt-1 text-xs text-ink-700/60">
                  {(Array.isArray(pb.questions) ? pb.questions : []).length} questions
                </p>
              </button>
              <Button
                variant="ghost"
                aria-label="Delete custom playbook"
                onClick={() => void onDeleteCustom(pb.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </section>

      {documents.length === 0 ? (
        <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
          <FileWarning className="h-7 w-7 text-ink-700/40" />
          <p className="text-sm text-ink-700/75">
            Index at least one READY document in the Library first.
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
          <label className="flex items-center gap-2 text-sm text-ink-800">
            <input
              type="checkbox"
              checked={strictMode}
              onChange={(e) => setStrictMode(e.target.checked)}
              className="rounded border-ink-800/30 text-tide-600 focus:ring-tide-400"
            />
            Strict grounding
          </label>
          <Button type="submit" disabled={busy || !documentId || (!playbookKey && !customId)}>
            {busy ? <Spinner className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {busy
              ? "Running playbook… (this may take a minute)"
              : customId
                ? "Run custom playbook"
                : "Run with RAG"}
          </Button>
        </form>
      )}

      {latest ? (
        <article className="surface space-y-4 p-6">
          <div>
            <h2 className="font-display text-2xl font-700 text-ink-950">{latest.title}</h2>
            <p className="mt-1 text-xs text-ink-700/60">
              {latest.document.title} · {latest.summary}
            </p>
          </div>
          {latest.results.map((row) => (
            <div key={row.question} className="border-t border-ink-800/10 pt-3">
              <p className="text-sm font-semibold text-ink-900">Q: {row.question}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-800">
                {row.answer}
              </p>
              <p className="mt-1 text-[11px] text-ink-700/55">
                confidence {Math.round((row.confidenceScore ?? 0) * 100)}% ·{" "}
                {row.grounded ? "grounded" : "weak / refused"}
              </p>
            </div>
          ))}
        </article>
      ) : null}

      {runs.length > 0 ? (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-700 text-ink-950">Recent runs</h2>
          {runs.slice(0, 8).map((run) => (
            <button
              key={run.id}
              type="button"
              onClick={() => setLatest(run)}
              className="surface-interactive block w-full p-4 text-left"
            >
              <p className="text-sm font-semibold text-ink-900">{run.title}</p>
              <p className="mt-1 text-xs text-ink-700/60">{run.document.title}</p>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
