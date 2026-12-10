import { UserRound } from "lucide-react";
import { cn } from "../../lib/cn";

type Props = {
  name?: string | null;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
};

const sizeClass = {
  sm: "h-7 w-7 text-[10px]",
  md: "h-9 w-9 text-xs",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
} as const;

const iconSize = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-6 w-6",
  xl: "h-8 w-8",
} as const;

function initialsFrom(name?: string | null) {
  if (!name?.trim()) return null;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Profile photo, or initials / generic dummy when none. */
export function UserAvatar({ name, avatarUrl, size = "md", className }: Props) {
  const initials = initialsFrom(name);

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name ? `${name} avatar` : "User avatar"}
        className={cn(
          "shrink-0 rounded-full object-cover ring-1 ring-ink-800/10",
          sizeClass[size],
          className,
        )}
      />
    );
  }

  if (initials) {
    return (
      <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center rounded-full bg-ink-900 font-bold text-foam-50 ring-1 ring-ink-800/10",
          sizeClass[size],
          className,
        )}
        title={name || undefined}
      >
        {initials}
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-tide-500/15 text-tide-700 ring-1 ring-ink-800/10",
        sizeClass[size],
        className,
      )}
      title="Account"
    >
      <UserRound className={iconSize[size]} />
    </span>
  );
}
