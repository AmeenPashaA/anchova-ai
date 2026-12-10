import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

export function Button({ className, variant = "primary", ...props }: Props) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tide-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 active:scale-[0.98]",
        variant === "primary" && "bg-ink-900 text-foam-50 hover:bg-ink-800 hover:shadow-md",
        variant === "secondary" &&
          "border border-ink-800/15 bg-white/70 text-ink-800 backdrop-blur hover:border-tide-500/40 hover:bg-white hover:shadow-sm",
        variant === "ghost" && "text-ink-700 hover:bg-ink-900/5 hover:text-ink-950",
        variant === "danger" && "bg-danger text-white hover:brightness-95",
        className,
      )}
      {...props}
    />
  );
}
