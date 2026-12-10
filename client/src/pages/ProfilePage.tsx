import { useEffect, useRef, useState, type FormEvent } from "react";
import { Camera, Trash2, UserRound, Save, KeyRound } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../features/auth/AuthContext";
import { Button } from "../components/ui/Button";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { Spinner } from "../components/ui/Spinner";
import { UserAvatar } from "../components/ui/UserAvatar";
import { getErrorMessage } from "../lib/errors";
import { notifySuccess, notifyError, confirmAction } from "../lib/feedback";

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState<"save" | "avatar" | "remove" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setName(user?.name || "");
  }, [user?.name]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy("save");
    try {
      await api.patch("/auth/me", {
        name: name.trim(),
        ...(newPassword
          ? { currentPassword, newPassword }
          : {}),
      });
      await refreshUser();
      setCurrentPassword("");
      setNewPassword("");
      notifySuccess("Profile updated");
    } catch (err) {
      setError(getErrorMessage(err, "Could not update profile"));
      notifyError(getErrorMessage(err, "Could not update profile"));
    } finally {
      setBusy(null);
    }
  }

  async function onAvatarChange(file: File | null) {
    if (!file) return;
    setError("");
    setBusy("avatar");
    try {
      const form = new FormData();
      form.append("avatar", file);
      await api.post("/auth/me/avatar", form);
      await refreshUser();
      notifySuccess("Avatar updated");
    } catch (err) {
      setError(getErrorMessage(err, "Could not upload avatar"));
      notifyError(getErrorMessage(err, "Could not upload avatar"));
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function onRemoveAvatar() {
    const ok = await confirmAction({
      title: "Remove avatar?",
      text: "Your nav will show initials instead.",
      confirmText: "Remove",
      danger: true,
    });
    if (!ok) return;
    setBusy("remove");
    try {
      await api.delete("/auth/me/avatar");
      await refreshUser();
      notifySuccess("Avatar removed");
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove avatar"));
      notifyError(getErrorMessage(err, "Could not remove avatar"));
    } finally {
      setBusy(null);
    }
  }

  if (!user) {
    return (
      <div className="grid place-items-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div>
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
          <UserRound className="h-3.5 w-3.5" />
          Account
        </p>
        <h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Profile</h1>
        <p className="mt-2 text-sm text-ink-700/75">
          Update how you appear in the workspace. Email stays as your login.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <section className="surface space-y-5 p-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="xl" />
          <div className="space-y-2 text-center sm:text-left">
            <p className="font-display text-lg font-700 text-ink-950">{user.name}</p>
            <p className="text-sm text-ink-700/65">{user.email}</p>
            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void onAvatarChange(e.target.files?.[0] || null)}
              />
              <Button
                type="button"
                variant="secondary"
                disabled={!!busy}
                onClick={() => fileRef.current?.click()}
              >
                {busy === "avatar" ? <Spinner className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                {user.avatarUrl ? "Change photo" : "Upload photo"}
              </Button>
              {user.avatarUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!!busy}
                  onClick={() => void onRemoveAvatar()}
                  aria-label="Remove avatar"
                >
                  {busy === "remove" ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                  Remove
                </Button>
              ) : null}
            </div>
            <p className="text-xs text-ink-700/50">PNG, JPEG, or WEBP · max 2 MB</p>
          </div>
        </div>
      </section>

      <form onSubmit={onSave} className="surface space-y-5 p-6">
        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
            Display name
          </span>
          <input
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
          />
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
            Email
          </span>
          <input className="input-field opacity-80" value={user.email} disabled readOnly />
        </label>

        <div className="space-y-3 border-t border-ink-800/10 pt-5">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
            <KeyRound className="h-3.5 w-3.5" />
            Change password (optional)
          </p>
          <label className="block space-y-1.5 text-sm">
            <span className="text-xs text-ink-700/60">Current password</span>
            <input
              className="input-field"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-xs text-ink-700/60">New password</span>
            <input
              className="input-field"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>
        </div>

        <Button type="submit" disabled={!!busy || name.trim().length < 2}>
          {busy === "save" ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          Save profile
        </Button>
      </form>
    </div>
  );
}
