import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Megaphone,
  Sparkles,
  ImagePlus,
  Eye,
  Send,
  Save,
  LayoutTemplate,
} from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { cn } from "../lib/cn";
import { confirmAction, notifyError, notifySuccess } from "../lib/feedback";

type Section = {
  id: string;
  type: "hero" | "splitLeft" | "splitRight" | "body" | "cta";
  headline: string;
  body: string;
  imageUrl?: string | null;
  imagePrompt?: string | null;
  citationExcerpts?: string[];
};

type Campaign = {
  id: string;
  title: string;
  subject: string;
  status: string;
  prompt: string;
  layoutKey: string;
  sections: Section[];
  documentId?: string | null;
  document?: { id: string; title: string; status: string } | null;
  sendLogs?: Array<{
    id: string;
    recipientEmail: string;
    status: string;
    createdAt: string;
    error?: string | null;
  }>;
};

const layouts = [
  { key: "mixed", label: "Mixed" },
  { key: "stacked", label: "Stacked" },
  { key: "leftImage", label: "Left image" },
  { key: "rightImage", label: "Right image" },
] as const;

export function CampaignEditorPage() {
  const { id } = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");
  const [sendMode, setSendMode] = useState("");

  async function load() {
    if (!id) return;
    const [c, d] = await Promise.all([api.get(`/campaigns/${id}`), api.get("/documents")]);
    const camp = c.data.data.campaign as Campaign;
    camp.sections = Array.isArray(camp.sections) ? camp.sections : [];
    setCampaign(camp);
    setDocuments((d.data.data.documents as DocumentItem[]).filter((x) => x.status === "READY"));
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load campaign"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function onSaveMeta(e: FormEvent) {
    e.preventDefault();
    if (!campaign || !id) return;
    setBusy("save");
    setError("");
    try {
      const res = await api.patch(`/campaigns/${id}`, {
        title: campaign.title,
        subject: campaign.subject,
        prompt: campaign.prompt,
        layoutKey: campaign.layoutKey,
        documentId: campaign.documentId || null,
        sections: campaign.sections,
      });
      const next = res.data.data.campaign as Campaign;
      next.sections = Array.isArray(next.sections) ? next.sections : [];
      setCampaign(next);
    } catch (err) {
      const message = getErrorMessage(err, "Could not save campaign");
      setError(message);
      notifyError(message);
    } finally {
      setBusy("");
    }
  }

  async function onCompose() {
    if (!id || !campaign) return;
    setBusy("compose");
    setError("");
    try {
      const res = await api.post(`/campaigns/${id}/compose`, {
        prompt: campaign.prompt,
        layoutKey: campaign.layoutKey,
        documentId: campaign.documentId || undefined,
      });
      const next = res.data.data.campaign as Campaign;
      next.sections = Array.isArray(next.sections) ? next.sections : [];
      setCampaign(next);
      notifySuccess(
        res.data.data.grounded
          ? "Sections composed from your document."
          : "Sections drafted — check citations and grounding.",
      );
    } catch (err) {
      const message = getErrorMessage(err, "Compose failed");
      setError(message);
      notifyError(message);
    } finally {
      setBusy("");
    }
  }

  async function onGenerateImage(sectionId: string) {
    if (!id) return;
    setBusy(`img-${sectionId}`);
    setError("");
    try {
      const res = await api.post(`/campaigns/${id}/generate-image`, { sectionId });
      const next = res.data.data.campaign as Campaign;
      next.sections = Array.isArray(next.sections) ? next.sections : [];
      setCampaign(next);
    } catch (err) {
      const message = getErrorMessage(err, "Image generation failed");
      setError(message);
      notifyError(message);
    } finally {
      setBusy("");
    }
  }

  async function onPreview() {
    if (!id) return;
    setBusy("preview");
    setError("");
    try {
      const res = await api.get(`/campaigns/${id}/preview`);
      setPreviewHtml(res.data.data.html);
      setSendMode(res.data.data.liveEmail ? "live" : "logged");
    } catch (err) {
      const message = getErrorMessage(err, "Preview failed");
      setError(message);
      notifyError(message);
    } finally {
      setBusy("");
    }
  }

  async function onSend() {
    if (!id) return;
    const ok = await confirmAction({
      title: "Send this campaign?",
      text: "Delivers to all recipients via Resend/SMTP when configured; otherwise logs sends for the demo.",
      confirmText: "Send / log",
    });
    if (!ok) return;
    setBusy("send");
    setError("");
    try {
      const res = await api.post(`/campaigns/${id}/send`, {});
      const next = res.data.data.campaign as Campaign;
      next.sections = Array.isArray(next.sections) ? next.sections : [];
      setCampaign(next);
      setSendMode(res.data.data.mode);
      notifySuccess(
        res.data.data.mode === "live"
          ? "Campaign sent via email provider."
          : "Deliveries logged (no SMTP/Resend configured).",
      );
    } catch (err) {
      const message = getErrorMessage(err, "Send failed");
      setError(message);
      notifyError(message);
    } finally {
      setBusy("");
    }
  }

  function updateSection(sectionId: string, patch: Partial<Section>) {
    setCampaign((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
      };
    });
  }

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || "Campaign not found"} />
        <Link to="/app/campaigns" className="link-quiet text-sm">
          Back to campaigns
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/app/campaigns"
            className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-700/70 transition hover:gap-2 hover:text-ink-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Campaigns
          </Link>
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
            <Megaphone className="h-3.5 w-3.5" />
            Editor · {campaign.status}
          </p>
          <h1 className="font-display text-3xl font-700 tracking-tight text-ink-950 sm:text-4xl">
            {campaign.title}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => void onPreview()} disabled={!!busy}>
            {busy === "preview" ? <Spinner className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            Preview
          </Button>
          <Button onClick={() => void onSend()} disabled={!!busy || campaign.sections.length === 0}>
            {busy === "send" ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            Send
          </Button>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />
      {sendMode ? (
        <p className="text-xs text-ink-700/60">
          Delivery mode: {sendMode === "live" ? "live provider" : "logged (demo-safe)"}
        </p>
      ) : null}

      <form onSubmit={onSaveMeta} className="surface space-y-4 p-6">
        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
            Title
          </span>
          <input
            className="input-field"
            value={campaign.title}
            onChange={(e) => setCampaign({ ...campaign, title: e.target.value })}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
            Subject
          </span>
          <input
            className="input-field"
            value={campaign.subject}
            onChange={(e) => setCampaign({ ...campaign, subject: e.target.value })}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
            Grounding document
          </span>
          <select
            className="input-field"
            value={campaign.documentId || ""}
            onChange={(e) => setCampaign({ ...campaign, documentId: e.target.value || null })}
          >
            <option value="">Select READY PDF…</option>
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
            Prompt
          </span>
          <textarea
            className="input-field min-h-28"
            placeholder="e.g. Announce the updated refund window to enterprise customers using only the MSA…"
            value={campaign.prompt}
            onChange={(e) => setCampaign({ ...campaign, prompt: e.target.value })}
          />
        </label>
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
            <LayoutTemplate className="h-3.5 w-3.5" />
            Layout
          </p>
          <div className="flex flex-wrap gap-2">
            {layouts.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => setCampaign({ ...campaign, layoutKey: l.key })}
                className={cn("chip", campaign.layoutKey === l.key && "chip-active")}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!!busy}>
            {busy === "save" ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            Save
          </Button>
          <Button
            type="button"
            onClick={() => void onCompose()}
            disabled={!!busy || !campaign.documentId || !campaign.prompt.trim()}
          >
            {busy === "compose" ? <Spinner className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            Compose with RAG
          </Button>
        </div>
      </form>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-700 text-ink-950">Sections</h2>
        {campaign.sections.length === 0 ? (
          <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
            <LayoutTemplate className="h-7 w-7 text-ink-700/40" />
            <p className="text-sm text-ink-700/70">
              No sections yet. Choose a document, write a prompt, and run Compose with RAG.
            </p>
          </div>
        ) : (
          campaign.sections.map((section) => (
            <article
              key={section.id}
              className="surface space-y-3 p-5 transition duration-200 hover:border-tide-500/25"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg bg-tide-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-tide-700">
                  {section.type}
                </span>
                <Button
                  variant="ghost"
                  onClick={() => void onGenerateImage(section.id)}
                  disabled={!!busy}
                >
                  {busy === `img-${section.id}` ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  Generate image
                </Button>
              </div>
              <input
                className="input-field"
                value={section.headline}
                onChange={(e) => updateSection(section.id, { headline: e.target.value })}
              />
              <textarea
                className="input-field min-h-24"
                value={section.body}
                onChange={(e) => updateSection(section.id, { body: e.target.value })}
              />
              {section.imageUrl ? (
                <img
                  src={section.imageUrl}
                  alt=""
                  className="max-h-48 w-full rounded-xl border border-ink-800/10 object-cover"
                />
              ) : null}
              {section.citationExcerpts?.length ? (
                <ul className="space-y-1 border-l-2 border-ember-400/50 pl-3 text-xs text-ink-700/70">
                  {section.citationExcerpts.map((c) => (
                    <li key={c}>“{c}”</li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))
        )}
      </section>

      {previewHtml ? (
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-700 text-ink-950">HTML preview</h2>
          <iframe
            title="Campaign preview"
            className="min-h-[480px] w-full rounded-2xl border border-ink-800/10 bg-white"
            srcDoc={previewHtml}
          />
        </section>
      ) : null}

      {campaign.sendLogs && campaign.sendLogs.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-700 text-ink-950">Send log</h2>
          <ul className="space-y-2">
            {campaign.sendLogs.map((log) => (
              <li key={log.id} className="surface p-3 text-xs text-ink-700/80">
                {log.recipientEmail} · {log.status}
                {log.error ? ` · ${log.error}` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
