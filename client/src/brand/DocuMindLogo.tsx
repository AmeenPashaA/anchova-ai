import { Link } from "react-router-dom";
import { cn } from "../lib/cn";
import { brand, colors } from "./tokens";

type LogoVariant = "mark" | "wordmark" | "lockup";
type LogoSize = "sm" | "md" | "lg" | "hero";

const sizeMap: Record<LogoSize, { mark: number; word: string; gap: string }> = {
  sm: { mark: 28, word: "text-base", gap: "gap-2" },
  md: { mark: 40, word: "text-xl", gap: "gap-3" },
  lg: { mark: 52, word: "text-2xl", gap: "gap-3.5" },
  hero: { mark: 72, word: "text-4xl", gap: "gap-4" },
};

type Props = {
  variant?: LogoVariant;
  size?: LogoSize;
  to?: string | null;
  className?: string;
  showAi?: boolean;
};

/** Geometric mark: folio + insight node (document intelligence). */
export function DocuMindMark({
  size = 40,
  className,
  title = brand.product,
}: {
  size?: number;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title}
    >
      <rect width="64" height="64" rx="14" fill={colors.ink[900]} />
      <path
        d="M16 14h22c5.5 0 10 4.5 10 10v26H26c-5.5 0-10-4.5-10-10V14z"
        fill={colors.tide[500]}
      />
      <path d="M38 14l10 10H42c-2.2 0-4-1.8-4-4V14z" fill={colors.tide[700]} />
      <path
        d="M22 24h16M22 30h12M22 36h14"
        stroke={colors.foam[100]}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="46" cy="46" r="11" fill={colors.ember[400]} />
      <path
        d="M46 40.5v11M40.5 46h11"
        stroke={colors.ink[900]}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="46" cy="46" r="2.2" fill={colors.ink[900]} />
    </svg>
  );
}

export function DocuMindLogo({
  variant = "lockup",
  size = "md",
  to = "/",
  className,
  showAi = true,
}: Props) {
  const s = sizeMap[size];

  const mark = <DocuMindMark size={s.mark} />;

  const wordmark = (
    <span className="leading-tight">
      <span
        className={cn(
          "block font-display font-700 tracking-tight text-ink-950",
          s.word,
        )}
      >
        {brand.name}
      </span>
      {showAi ? (
        <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-tide-600">
          AI
        </span>
      ) : null}
    </span>
  );

  const content =
    variant === "mark" ? (
      mark
    ) : variant === "wordmark" ? (
      wordmark
    ) : (
      <span className={cn("inline-flex items-center", s.gap)}>
        <span className="shrink-0 shadow-glow rounded-[14px] overflow-hidden">{mark}</span>
        {wordmark}
      </span>
    );

  if (to === null) {
    return <span className={cn("inline-flex items-center", className)}>{content}</span>;
  }

  return (
    <Link
      to={to}
      className={cn("group inline-flex items-center transition hover:opacity-95", className)}
      aria-label={brand.product}
    >
      {content}
    </Link>
  );
}
