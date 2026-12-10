import { useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { DocuMindLogo } from "../brand";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { PasswordField } from "../components/ui/PasswordField";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { useAuth } from "../features/auth/AuthContext";
import { ApiError, getErrorMessage, getValidationIssues } from "../lib/errors";
import { getPasswordIssues } from "../lib/password";

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const localPasswordIssues = useMemo(() => getPasswordIssues(password), [password]);

  if (user) return <Navigate to="/app" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setIssues([]);

    try {
      if (name.trim().length < 2) {
        throw new Error("Name must be at least 2 characters");
      }
      if (localPasswordIssues.length > 0) {
        setIssues(localPasswordIssues);
        throw new Error("Password does not meet requirements");
      }

      await register(name.trim(), email.trim(), password);
      navigate("/app", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed"));
      if (err instanceof ApiError) {
        setIssues(getValidationIssues(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md space-y-8">
        <DocuMindLogo variant="lockup" size="lg" />
        <div className="surface p-8">
          <h1 className="font-display text-3xl font-700 text-ink-950">Create account</h1>
          <p className="mt-2 text-sm text-ink-700/70">
            Start uploading documents and chatting with citations.
          </p>
          <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
            <Input
              label="Name"
              name="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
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
              autoComplete="new-password"
              required
              showStrength
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <ErrorBanner
              message={error}
              issues={issues}
              onDismiss={() => {
                setError("");
                setIssues([]);
              }}
            />
            <Button
              type="submit"
              className="w-full"
              disabled={busy || (password.length > 0 && localPasswordIssues.length > 0)}
            >
              {busy ? "Creating…" : "Create account"}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-ink-700/70">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-tide-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
