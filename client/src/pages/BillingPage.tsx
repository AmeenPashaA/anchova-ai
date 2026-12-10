import { useEffect, useState } from "react";
import {
  CreditCard,
  Sparkles,
  Zap,
  ArrowUpRight,
  Coins,
  Check,
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../features/auth/AuthContext";
import { Button } from "../components/ui/Button";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { Spinner } from "../components/ui/Spinner";
import { getErrorMessage } from "../lib/errors";
import { notifySuccess, notifyError } from "../lib/feedback";
import { cn } from "../lib/cn";

type BillingMe = {
  plan: "BASIC" | "PREMIUM";
  creditBalance: number;
  costs: Record<string, number>;
  packs: { BASIC: number; PREMIUM: number };
  included: { BASIC: number; PREMIUM: number };
};

type LedgerRow = {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  action: string | null;
  createdAt: string;
};

const COST_LABELS: Record<string, string> = {
  document_ingest: "PDF ingest / index",
  chat: "Grounded chat answer",
  chat_regenerate: "Regenerate answer",
  compare: "Compare documents",
  playbook_run: "Playbook run",
  campaign_compose: "Campaign compose",
  campaign_image: "Campaign section image",
  insights: "Regenerate insights",
  glossary: "Glossary extract",
  sensitivity: "Sensitivity scan",
  red_flags: "Red-flag scan",
  auto_tag: "Auto-tag",
  semantic_search: "Semantic search",
};

export function BillingPage() {
  const { refreshUser } = useAuth();
  const [billing, setBilling] = useState<BillingMe | null>(null);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"upgrade" | "topup" | null>(null);
  const [error, setError] = useState("");

  async function load() {
    const [meRes, ledRes] = await Promise.all([
      api.get("/billing/me"),
      api.get("/billing/ledger", { params: { limit: 30 } }),
    ]);
    setBilling(meRes.data.data);
    setLedger(ledRes.data.data.ledger || []);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load billing"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onUpgrade() {
    setBusy("upgrade");
    setError("");
    try {
      await api.post("/billing/upgrade");
      await load();
      await refreshUser();
      notifySuccess("Upgraded to Premium");
    } catch (err) {
      setError(getErrorMessage(err, "Upgrade failed"));
      notifyError(getErrorMessage(err, "Upgrade failed"));
    } finally {
      setBusy(null);
    }
  }

  async function onTopUp() {
    setBusy("topup");
    setError("");
    try {
      const res = await api.post("/billing/top-up");
      await load();
      await refreshUser();
      notifySuccess(`Added ${res.data.data.added} credits`);
    } catch (err) {
      setError(getErrorMessage(err, "Top-up failed"));
      notifyError(getErrorMessage(err, "Top-up failed"));
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const plan = billing?.plan || "BASIC";
  const balance = billing?.creditBalance ?? 0;
  const pack = billing?.packs?.[plan] ?? 3;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <CreditCard className="h-3.5 w-3.5" />
          Credits
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Billing</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Basic and Premium share the same product. Credits meter OpenRouter AI work. Demo upgrade /
          top-up — Stripe comes later.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <section className="surface flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-700/55">
            Wallet
          </p>
          <p className="mt-1 font-display text-4xl font-700 tabular-nums text-ink-950">
            {balance}
            <span className="ml-2 text-base font-semibold text-ink-700/55">credits</span>
          </p>
          <p className="mt-1 text-sm text-ink-700/65">
            Plan · <span className="font-semibold text-ink-900">{plan}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {plan !== "PREMIUM" ? (
            <Button disabled={!!busy} onClick={() => void onUpgrade()}>
              {busy === "upgrade" ? <Spinner className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              Upgrade to Premium
            </Button>
          ) : null}
          <Button variant="secondary" disabled={!!busy} onClick={() => void onTopUp()}>
            {busy === "topup" ? <Spinner className="h-4 w-4" /> : <Coins className="h-4 w-4" />}
            Top up +{pack}
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <article
          className={cn(
            "surface space-y-3 p-5",
            plan === "BASIC" && "ring-2 ring-tide-500/30",
          )}
        >
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-tide-600" />
            <h2 className="font-display text-xl font-700 text-ink-950">Basic</h2>
          </div>
          <p className="font-display text-3xl font-700 tabular-nums text-ink-950">
            {billing?.included.BASIC ?? 3}
            <span className="ml-1 text-sm font-semibold text-ink-700/55">starter credits</span>
          </p>
          <ul className="space-y-1.5 text-sm text-ink-700/75">
            <li className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-tide-600" /> Full RAG workspace
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-tide-600" /> Top-up packs of +
              {billing?.packs.BASIC ?? 3}
            </li>
          </ul>
          {plan === "BASIC" ? (
            <p className="text-xs font-semibold uppercase tracking-wider text-tide-700">Current plan</p>
          ) : null}
        </article>

        <article
          className={cn(
            "surface space-y-3 p-5",
            plan === "PREMIUM" && "ring-2 ring-tide-500/30",
          )}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-ember-500" />
            <h2 className="font-display text-xl font-700 text-ink-950">Premium</h2>
          </div>
          <p className="font-display text-3xl font-700 tabular-nums text-ink-950">
            {billing?.included.PREMIUM ?? 15}
            <span className="ml-1 text-sm font-semibold text-ink-700/55">included pool</span>
          </p>
          <ul className="space-y-1.5 text-sm text-ink-700/75">
            <li className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-tide-600" /> Same features as Basic
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-tide-600" /> Top-up packs of +
              {billing?.packs.PREMIUM ?? 15}
            </li>
          </ul>
          {plan === "PREMIUM" ? (
            <p className="text-xs font-semibold uppercase tracking-wider text-tide-700">Current plan</p>
          ) : (
            <Button
              variant="secondary"
              className="w-full"
              disabled={!!busy}
              onClick={() => void onUpgrade()}
            >
              <ArrowUpRight className="h-4 w-4" />
              Upgrade (demo)
            </Button>
          )}
        </article>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-700 text-ink-950">What costs credits</h2>
        <div className="surface overflow-hidden">
          <ul className="divide-y divide-ink-800/10">
            {Object.entries(billing?.costs || {}).map(([key, cost]) => (
              <li
                key={key}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
              >
                <span className="text-ink-800">{COST_LABELS[key] || key}</span>
                <span className="font-semibold tabular-nums text-ink-950">{cost}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ink-700/55">
          Free: library CRUD, keyword search, hubs, evidence JSON, notes, bookmarks, campaign
          preview/send-log.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-700 text-ink-950">Ledger</h2>
        {ledger.length === 0 ? (
          <div className="surface px-6 py-10 text-center text-sm text-ink-700/65">
            No ledger entries yet.
          </div>
        ) : (
          <ul className="surface divide-y divide-ink-800/10 overflow-hidden">
            {ledger.map((row) => (
              <li key={row.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-semibold text-ink-900">
                    {row.reason}
                    {row.action ? ` · ${row.action}` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-700/55">
                    {new Date(row.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={cn(
                      "font-semibold tabular-nums",
                      row.delta >= 0 ? "text-tide-700" : "text-ink-900",
                    )}
                  >
                    {row.delta >= 0 ? `+${row.delta}` : row.delta}
                  </p>
                  <p className="text-xs text-ink-700/55">bal {row.balanceAfter}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
