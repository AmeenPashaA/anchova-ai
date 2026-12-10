import { AlertCircle, X } from "lucide-react";
import { cn } from "../../lib/cn";

type Props = {
  message: string;
  issues?: string[];
  onDismiss?: () => void;
  className?: string;
};

export function ErrorBanner({ message, issues = [], onDismiss, className }: Props) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={cn(
        "flex gap-3 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{message}</p>
        {issues.length > 0 ? (
          <ul className="mt-1 list-disc space-y-0.5 pl-4 opacity-90">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        ) : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded-lg p-1 transition hover:bg-danger/10"
          aria-label="Dismiss error"
          title="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
