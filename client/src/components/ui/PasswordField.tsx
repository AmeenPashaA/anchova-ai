import { useMemo, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "../../lib/cn";
import { getPasswordIssues, passwordStrengthLabel } from "../../lib/password";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: string;
  showStrength?: boolean;
  error?: string;
};

export function PasswordField({
  label = "Password",
  showStrength = false,
  error,
  className,
  id,
  value,
  ...props
}: Props) {
  const [visible, setVisible] = useState(false);
  const inputId = id || props.name || "password";
  const password = typeof value === "string" ? value : "";

  const strength = useMemo(() => passwordStrengthLabel(password), [password]);
  const issues = useMemo(
    () => (showStrength && password ? getPasswordIssues(password) : []),
    [password, showStrength],
  );

  return (
    <div className="space-y-1.5">
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
          {label}
        </span>
        <div className="relative">
          <input
            id={inputId}
            type={visible ? "text" : "password"}
            value={value}
            className={cn("input-field pr-12", className)}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-700/55 hover:bg-ink-900/5 hover:text-ink-800"
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </label>

      {showStrength && password ? (
        <div className="space-y-1">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={cn(
                  "h-1 flex-1 rounded-full bg-ink-800/10",
                  strength === "weak" && i === 0 && "bg-red-500",
                  strength === "ok" && i <= 1 && "bg-ember-500",
                  strength === "strong" && "bg-tide-500",
                )}
              />
            ))}
          </div>
          <p className="text-xs text-ink-700/60">
            {strength === "weak"
              ? `Needs: ${issues.join(", ") || "stronger password"}`
              : strength === "ok"
                ? "Good password"
                : "Strong password"}
          </p>
        </div>
      ) : null}

      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </div>
  );
}
