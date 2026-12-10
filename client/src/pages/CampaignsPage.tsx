import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Megaphone,
  Plus,
  Trash2,
  Users,
  Palette,
  Upload,
  Inbox,
} from "lucide-react";
import api, { type DocumentItem } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Spinner } from "../components/ui/Spinner";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { getErrorMessage } from "../lib/errors";
import { cn } from "../lib/cn";
import { confirmAction, notifyError, notifySuccess } from "../lib/feedback";

type Tab = "campaigns" | "brand" | "recipients";

type CampaignRow = {
  id: string;
  title: string;
  subject: string;
  status: "DRAFT" | "READY" | "SENT";
  layoutKey: string;
  updatedAt: string;
  document?: { id: string; title: string } | null;
  _count?: { sendLogs: number };
};

type BrandKit = {
  id: string;
  brandName: string;
  tagline?: string | null;
  logoUrl?: string | null;
  primaryColor: string;
  accentColor: string;
  footerHtml?: string | null;
  replyTo?: string | null;
};

type Recipient = {
  id: string;
  email: string;
  name?: string | null;
  tags?: string[] | null;
};

export function CampaignsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("campaigns");
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [brand, setBrand] = useState<BrandKit | null>(null);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [title, setTitle] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [brandName, setBrandName] = useState("");
  const [tagline, setTagline] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#0F766E");
  const [accentColor, setAccentColor] = useState("#EA580C");
  const [footerHtml, setFooterHtml] = useState("");
  const [replyTo, setReplyTo] = useState("");

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [csv, setCsv] = useState("");

  async function load() {
    const [c, d, b, r] = await Promise.all([
      api.get("/campaigns"),
      api.get("/documents"),
      api.get("/brand-kit"),
      api.get("/recipients"),
    ]);
    setCampaigns(c.data.data.campaigns);
    const ready = (d.data.data.documents as DocumentItem[]).filter((x) => x.status === "READY");
    setDocuments(ready);
    if (ready[0] && !documentId) setDocumentId(ready[0].id);
    const kit = b.data.data.brandKit as BrandKit | null;
    setBrand(kit);
    if (kit) {
      setBrandName(kit.brandName);
      setTagline(kit.tagline || "");
      setPrimaryColor(kit.primaryColor);
      setAccentColor(kit.accentColor);
      setFooterHtml(kit.footerHtml || "");
      setReplyTo(kit.replyTo || "");
    }
    setRecipients(r.data.data.recipients);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load campaigns"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/campaigns", {
        title: title.trim(),
        documentId: documentId || undefined,
        layoutKey: "mixed",
      });
      setTitle("");
      const campaign = res.data.data.campaign as CampaignRow;
      setCampaigns((prev) => [campaign, ...prev]);
      notifySuccess("Campaign created.");
      navigate(`/app/campaigns/${campaign.id}`);
    } catch (err) {
      const message = getErrorMessage(err, "Could not create campaign");
      setError(message);
      notifyError(message);
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteCampaign(id: string) {
    const ok = await confirmAction({
      title: "Delete campaign?",
      text: "This removes the draft and send history for this campaign.",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/campaigns/${id}`);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      notifySuccess("Campaign deleted.");
    } catch (err) {
      const message = getErrorMessage(err, "Could not delete campaign");
      setError(message);
      notifyError(message);
    }
  }

  async function onSaveBrand(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.put("/brand-kit", {
        brandName,
        tagline: tagline || null,
        primaryColor,
        accentColor,
        footerHtml: footerHtml || null,
        replyTo: replyTo || null,
        logoUrl: brand?.logoUrl || null,
      });
      setBrand(res.data.data.brandKit);
    } catch (err) {
      const message = getErrorMessage(err, "Could not save brand kit");
      setError(message);
      notifyError(message);
    } finally {
      setBusy(false);
    }
  }

  async function onLogo(file?: File | null) {
    if (!file) return;
    const form = new FormData();
    form.append("logo", file);
    try {
      const res = await api.post("/brand-kit/logo", form);
      setBrand(res.data.data.brandKit);
    } catch (err) {
      const message = getErrorMessage(err, "Logo upload failed");
      setError(message);
      notifyError(message);
    }
  }

  async function onAddRecipient(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await api.post("/recipients", { email, name: name || undefined });
      setRecipients((prev) => [res.data.data.recipient, ...prev]);
      setEmail("");
      setName("");
    } catch (err) {
      const message = getErrorMessage(err, "Could not add recipient");
      setError(message);
      notifyError(message);
    }
  }

  async function onBulkCsv(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await api.post("/recipients/bulk", { csv });
      setCsv("");
      await load();
      notifySuccess(
        `Imported ${res.data.data.created} recipient(s) (skipped ${res.data.data.skipped}).`,
      );
    } catch (err) {
      const message = getErrorMessage(err, "CSV import failed");
      setError(message);
      notifyError(message);
    }
  }

  async function onDeleteRecipient(id: string) {
    const ok = await confirmAction({
      title: "Remove recipient?",
      text: "They won’t receive future campaign sends from this list.",
      confirmText: "Remove",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/recipients/${id}`);
      setRecipients((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      const message = getErrorMessage(err, "Could not delete recipient");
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
          <Megaphone className="h-3.5 w-3.5" />
          Grounded outreach
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Campaigns</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-700/75">
          Document-backed marketing emails — brand kit, recipients, left/right image sections, RAG
          compose, then preview or send.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["campaigns", "Campaigns", Megaphone],
            ["brand", "Brand kit", Palette],
            ["recipients", "Recipients", Users],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn("chip", tab === key && "chip-active")}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {tab === "campaigns" ? (
        <div className="space-y-6">
          <form onSubmit={onCreate} className="surface space-y-3 p-6">
            <input
              className="input-field"
              placeholder="Campaign title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <select
              className="input-field"
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
            >
              <option value="">Grounding document (optional now)</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
            <Button type="submit" disabled={busy || !title.trim()}>
              <Plus className="h-4 w-4" />
              Create campaign
            </Button>
          </form>

          {campaigns.length === 0 ? (
            <div className="surface flex flex-col items-center gap-3 px-6 py-14 text-center">
              <Inbox className="h-8 w-8 text-tide-600" />
              <p className="text-sm text-ink-700/75">
                No campaigns yet. Create one, then compose from a READY PDF.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {campaigns.map((c) => (
                <article
                  key={c.id}
                  className="surface-interactive flex items-center justify-between gap-3 p-4"
                >
                  <Link to={`/app/campaigns/${c.id}`} className="min-w-0 text-left">
                    <p className="font-display text-lg font-700 text-ink-950 transition group-hover:text-tide-700">
                      {c.title}
                    </p>
                    <p className="mt-1 text-xs text-ink-700/60">
                      {c.status} · {c.layoutKey}
                      {c.document ? ` · ${c.document.title}` : ""}
                      {c._count ? ` · ${c._count.sendLogs} sends` : ""}
                    </p>
                  </Link>
                  <Button
                    variant="ghost"
                    aria-label="Delete campaign"
                    onClick={() => void onDeleteCampaign(c.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === "brand" ? (
        <form onSubmit={onSaveBrand} className="surface space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-4">
            {brand?.logoUrl ? (
              <img
                src={brand.logoUrl}
                alt=""
                className="h-12 w-auto rounded-lg border border-ink-800/10 bg-white object-contain p-1"
              />
            ) : (
              <div className="grid h-12 w-12 place-items-center rounded-lg bg-tide-500/10 text-tide-700">
                <Palette className="h-5 w-5" />
              </div>
            )}
            <label className="btn-secondary cursor-pointer">
              <Upload className="h-4 w-4" />
              Upload logo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => void onLogo(e.target.files?.[0])}
              />
            </label>
          </div>
          <input
            className="input-field"
            placeholder="Brand name"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            required
          />
          <input
            className="input-field"
            placeholder="Tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
              Primary
              <input
                type="color"
                className="input-field h-11 p-1"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
              Accent
              <input
                type="color"
                className="input-field h-11 p-1"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
              />
            </label>
          </div>
          <input
            className="input-field"
            placeholder="Reply-to email"
            value={replyTo}
            onChange={(e) => setReplyTo(e.target.value)}
          />
          <textarea
            className="input-field min-h-24"
            placeholder="Footer HTML or text"
            value={footerHtml}
            onChange={(e) => setFooterHtml(e.target.value)}
          />
          <Button type="submit" disabled={busy || !brandName.trim()}>
            Save brand kit
          </Button>
        </form>
      ) : null}

      {tab === "recipients" ? (
        <div className="space-y-6">
          <form onSubmit={onAddRecipient} className="surface flex flex-col gap-3 p-6 sm:flex-row">
            <input
              className="input-field"
              type="email"
              placeholder="email@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              className="input-field"
              placeholder="Name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Button type="submit">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>

          <form onSubmit={onBulkCsv} className="surface space-y-3 p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
              Bulk CSV
            </p>
            <textarea
              className="input-field min-h-28 font-mono text-xs"
              placeholder={"email,name,tags\nalice@acme.com,Alice,legal|vendor"}
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
            />
            <Button type="submit" disabled={!csv.trim()}>
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>
          </form>

          {recipients.length === 0 ? (
            <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
              <Users className="h-7 w-7 text-ink-700/40" />
              <p className="text-sm text-ink-700/75">No recipients yet.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {recipients.map((r) => (
                <li
                  key={r.id}
                  className="surface flex items-center justify-between gap-3 p-3 transition duration-200 hover:border-tide-500/25"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink-900">{r.email}</p>
                    {r.name ? <p className="text-xs text-ink-700/60">{r.name}</p> : null}
                  </div>
                  <Button
                    variant="ghost"
                    aria-label="Delete recipient"
                    onClick={() => void onDeleteRecipient(r.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
