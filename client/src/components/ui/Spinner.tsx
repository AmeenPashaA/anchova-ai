import { cn } from "../../lib/cn";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-5 w-5 animate-spin rounded-full border-2 border-tide-500/25 border-t-tide-500",
        className,
      )}
      aria-label="Loading"
    />
  );
}
