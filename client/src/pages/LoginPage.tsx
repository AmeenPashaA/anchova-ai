import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { DocuMindLogo } from "../brand";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { PasswordField } from "../components/ui/PasswordField";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { useAuth } from "../features/auth/AuthContext";
import { getErrorMessage } from "../lib/errors";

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
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Login failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md space-y-8">
        <DocuMindLogo variant="lockup" size="lg" />
        <div className="surface p-8">
          <h1 className="font-display text-3xl font-700 text-ink-950">Welcome back</h1>
          <p className="mt-2 text-sm text-ink-700/70">Sign in to continue to your library.</p>
          <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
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
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-ink-700/70">
            New here?{" "}
            <Link to="/register" className="font-semibold text-tide-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
