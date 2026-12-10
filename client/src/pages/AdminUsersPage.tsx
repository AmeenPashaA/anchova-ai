import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  Shield,
  Search,
  Ban,
  CheckCircle2,
  Coins,
  RefreshCw,
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../features/auth/AuthContext";
import { Button } from "../components/ui/Button";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { Spinner } from "../components/ui/Spinner";
import { UserAvatar } from "../components/ui/UserAvatar";
import { getErrorMessage } from "../lib/errors";
import { notifySuccess, notifyError, confirmAction } from "../lib/feedback";
import { cn } from "../lib/cn";

type AdminUserRow = {
  id: string;
  email: string;
  name: string;
  role: "USER" | "ADMIN";
  plan: "BASIC" | "PREMIUM";
  creditBalance: number;
  avatarUrl?: string | null;
  disabledAt: string | null;
  createdAt: string;
  documentCount: number;
  campaignCount: number;
};

type Detail = {
  user: AdminUserRow & { premiumGrantedAt?: string | null };
  ledger: Array<{
    id: string;
    delta: number;
    balanceAfter: number;
    reason: string;
    action: string | null;
    createdAt: string;
  }>;
};

export function AdminUsersPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState("");
  const [role, setRole] = useState("");
  const [disabled, setDisabled] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Detail | null>(null);
  const [creditDelta, setCreditDelta] = useState("5");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    const res = await api.get("/admin/users", {
      params: {
        q: q || undefined,
        plan: plan || undefined,
        role: role || undefined,
        disabled: disabled || undefined,
        pageSize: 50,
      },
    });
    setRows(res.data.data.users || []);
    setTotal(res.data.data.total || 0);
  }, [q, plan, role, disabled]);

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    let cancelled = false;
    (async () => {
      try {
        await load();
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load users"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.role, load]);

  if (user?.role !== "ADMIN") {
    return <Navigate to="/app" replace />;
  }

  async function openDetail(id: string) {
    setBusyId(id);
    try {
      const res = await api.get(`/admin/users/${id}`);
      setSelected(res.data.data);
    } catch (err) {
      notifyError(getErrorMessage(err, "Failed to load user"));
    } finally {
      setBusyId(null);
    }
  }

  async function onSetPlan(id: string, next: "BASIC" | "PREMIUM") {
    setBusyId(id);
    try {
      const res = await api.patch(`/admin/users/${id}`, { plan: next });
      setSelected(res.data.data);
      await load();
      notifySuccess(`Plan set to ${next}`);
    } catch (err) {
      notifyError(getErrorMessage(err, "Could not update plan"));
    } finally {
      setBusyId(null);
    }
  }

  async function onAdjustCredits(id: string) {
    const delta = Number(creditDelta);
    if (!Number.isInteger(delta) || delta === 0) {
      notifyError("Enter a non-zero integer credit delta");
      return;
    }
    setBusyId(id);
    try {
      const res = await api.patch(`/admin/users/${id}`, { creditDelta: delta });
      setSelected(res.data.data);
      await load();
      notifySuccess(`Credits adjusted by ${delta}`);
    } catch (err) {
      notifyError(getErrorMessage(err, "Could not adjust credits"));
    } finally {
      setBusyId(null);
    }
  }

  async function onToggleDisable(row: AdminUserRow) {
    const disabling = !row.disabledAt;
    if (disabling) {
      const ok = await confirmAction({
        title: `Disable ${row.email}?`,
        text: "They will not be able to sign in until re-enabled.",
        confirmText: "Disable",
        danger: true,
      });
      if (!ok) return;
    }
    setBusyId(row.id);
    try {
      const res = await api.post(
        `/admin/users/${row.id}/${disabling ? "disable" : "enable"}`,
      );
      setSelected(res.data.data);
      await load();
      notifySuccess(disabling ? "User disabled" : "User enabled");
    } catch (err) {
      notifyError(getErrorMessage(err, "Could not update account status"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <Shield className="h-3.5 w-3.5" />
          Operator
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Admin</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Manage users, plans, and credit wallets. Soft-disable blocks login — you cannot disable
          yourself.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <form
        className="surface flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setLoading(true);
          void load()
            .catch((err) => setError(getErrorMessage(err, "Search failed")))
            .finally(() => setLoading(false));
        }}
      >
        <label className="min-w-0 flex-1 space-y-1 text-sm sm:min-w-[12rem]">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/60">
            Search
          </span>
          <input
            className="input-field"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name or email"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/60">
            Plan
          </span>
          <select className="input-field" value={plan} onChange={(e) => setPlan(e.target.value)}>
            <option value="">All</option>
            <option value="BASIC">BASIC</option>
            <option value="PREMIUM">PREMIUM</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/60">
            Role
          </span>
          <select className="input-field" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All</option>
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/60">
            Status
          </span>
          <select
            className="input-field"
            value={disabled}
            onChange={(e) => setDisabled(e.target.value)}
          >
            <option value="">All</option>
            <option value="false">Active</option>
            <option value="true">Disabled</option>
          </select>
        </label>
        <Button type="submit">
          <Search className="h-4 w-4" />
          Filter
        </Button>
      </form>

      {loading ? (
        <div className="grid place-items-center py-16">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/55">
              {total} users
            </p>
            <ul className="surface divide-y divide-ink-800/10 overflow-hidden">
              {rows.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => void openDetail(row.id)}
                    className={cn(
                      "flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/60",
                      selected?.user.id === row.id && "bg-tide-500/5",
                    )}
                  >
                    <UserAvatar name={row.name} avatarUrl={row.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-950">{row.name}</p>
                      <p className="truncate text-xs text-ink-700/60">{row.email}</p>
                    </div>
                    <div className="hidden text-right text-xs sm:block">
                      <p className="font-semibold text-ink-900">
                        {row.plan} · {row.creditBalance} cr
                      </p>
                      <p className="text-ink-700/50">
                        {row.role}
                        {row.disabledAt ? " · disabled" : ""}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
              {rows.length === 0 ? (
                <li className="px-4 py-10 text-center text-sm text-ink-700/65">No users match.</li>
              ) : null}
            </ul>
          </section>

          <section className="surface space-y-4 p-5">
            {!selected ? (
              <p className="py-10 text-center text-sm text-ink-700/65">
                Select a user to manage plan, credits, or access.
              </p>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <UserAvatar
                    name={selected.user.name}
                    avatarUrl={selected.user.avatarUrl}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-700 text-ink-950">
                      {selected.user.name}
                    </h2>
                    <p className="text-sm text-ink-700/70">{selected.user.email}</p>
                    <p className="mt-1 text-xs text-ink-700/55">
                      {selected.user.documentCount} docs · {selected.user.campaignCount} campaigns ·{" "}
                      {selected.user.role} · {selected.user.plan} · {selected.user.creditBalance}{" "}
                      credits
                    </p>
                    {selected.user.premiumGrantedAt ? (
                      <p className="mt-1 text-xs text-ink-700/55">
                        Premium granted {new Date(selected.user.premiumGrantedAt).toLocaleString()}
                      </p>
                    ) : null}
                    {selected.user.disabledAt ? (
                      <p className="mt-1 text-xs font-semibold text-danger">Disabled</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={selected.user.plan === "BASIC" ? "primary" : "secondary"}
                    disabled={!!busyId}
                    onClick={() => void onSetPlan(selected.user.id, "BASIC")}
                  >
                    Basic
                  </Button>
                  <Button
                    variant={selected.user.plan === "PREMIUM" ? "primary" : "secondary"}
                    disabled={!!busyId}
                    onClick={() => void onSetPlan(selected.user.id, "PREMIUM")}
                  >
                    Premium
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={!!busyId || selected.user.id === user?.id}
                    onClick={() => void onToggleDisable(selected.user)}
                  >
                    {selected.user.disabledAt ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Enable
                      </>
                    ) : (
                      <>
                        <Ban className="h-4 w-4" /> Disable
                      </>
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={!!busyId}
                    onClick={() => void openDetail(selected.user.id)}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex flex-wrap items-end gap-2 border-t border-ink-800/10 pt-4">
                  <label className="space-y-1 text-sm">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/60">
                      Credit delta
                    </span>
                    <input
                      className="input-field w-28"
                      value={creditDelta}
                      onChange={(e) => setCreditDelta(e.target.value)}
                      inputMode="numeric"
                    />
                  </label>
                  <Button
                    disabled={!!busyId}
                    onClick={() => void onAdjustCredits(selected.user.id)}
                  >
                    {busyId === selected.user.id ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <Coins className="h-4 w-4" />
                    )}
                    Apply
                  </Button>
                  <p className="text-xs text-ink-700/55">
                    Balance {selected.user.creditBalance} · use negative to subtract
                  </p>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/55">
                    Recent ledger
                  </h3>
                  <ul className="max-h-64 space-y-1 overflow-y-auto text-xs">
                    {selected.ledger.map((row) => (
                      <li
                        key={row.id}
                        className="flex justify-between gap-2 rounded-lg bg-white/50 px-2 py-1.5"
                      >
                        <span>
                          {row.reason}
                          {row.action ? ` · ${row.action}` : ""}
                        </span>
                        <span className="tabular-nums font-semibold">
                          {row.delta >= 0 ? `+${row.delta}` : row.delta} → {row.balanceAfter}
                        </span>
                      </li>
                    ))}
                    {selected.ledger.length === 0 ? (
                      <li className="text-ink-700/55">No ledger rows.</li>
                    ) : null}
                  </ul>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
