import { useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { PasswordField } from "../components/ui/PasswordField";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { AuthShell } from "../components/layout/AuthShell";
import { useAuth } from "../features/auth/AuthContext";
import { ApiError, getErrorMessage, getValidationIssues } from "../lib/errors";
import { getPasswordIssues } from "../lib/password";
import { notifyError, notifySuccess } from "../lib/feedback";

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
      notifySuccess("Account created.");
      navigate("/app", { replace: true });
    } catch (err) {
      const message = getErrorMessage(err, "Registration failed");
      setError(message);
      notifyError(message);
      if (err instanceof ApiError) {
        setIssues(getValidationIssues(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Upload workplace PDFs, ask grounded questions, run playbooks, export evidence, and ship grounded campaigns."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="link-quiet font-semibold">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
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
          className="w-full py-3"
          disabled={busy || (password.length > 0 && localPasswordIssues.length > 0)}
        >
          {busy ? "Creating workspace…" : "Create account"}
        </Button>
        <p className="text-center text-[11px] leading-relaxed text-ink-700/55">
          Free local portfolio demo. Your documents stay in your Postgres — not a public chat
          model’s training loop.
        </p>
      </form>
    </AuthShell>
  );
}
