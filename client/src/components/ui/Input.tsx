import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export function Input({ label, error, className, id, ...props }: Props) {
  const inputId = id || props.name;
  return (
    <label className="block space-y-1.5">
      {label ? (
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/70">
          {label}
        </span>
      ) : null}
      <input id={inputId} className={cn("input-field", className)} {...props} />
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </label>
  );
}
