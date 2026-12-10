import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { PasswordField } from "../components/ui/PasswordField";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { AuthShell } from "../components/layout/AuthShell";
import { useAuth } from "../features/auth/AuthContext";
import { getErrorMessage } from "../lib/errors";
import { notifyError, notifySuccess } from "../lib/feedback";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/app";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/app" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      if (!email.trim() || !password) {
        throw new Error("Email and password are required");
      }
      await login(email.trim(), password);
      notifySuccess("Signed in.");
      navigate(from, { replace: true });
    } catch (err) {
      const message = getErrorMessage(err, "Login failed");
      setError(message);
      notifyError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Private RAG workspace — library, playbooks, evidence packs, and grounded campaigns."
      footer={
        <>
          New here?{" "}
          <Link to="/register" className="link-quiet font-semibold">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <ErrorBanner message={error} onDismiss={() => setError("")} />
        <Button type="submit" className="w-full py-3" disabled={busy}>
          {busy ? "Signing in…" : "Sign in to workspace"}
        </Button>
      </form>
    </AuthShell>
  );
}
