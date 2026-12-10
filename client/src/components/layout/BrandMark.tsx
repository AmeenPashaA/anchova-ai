import { Link } from "react-router-dom";

export function BrandMark({ to = "/" }: { to?: string }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-3">
      <span className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-ink-900 shadow-glow">
        <span className="absolute inset-0 bg-gradient-to-br from-tide-400/40 to-transparent" />
        <span className="font-display text-lg font-800 text-foam-50">D</span>
      </span>
      <span className="leading-tight">
        <span className="block font-display text-xl font-700 tracking-tight text-ink-950 group-hover:text-ink-800">
          DocuMind
        </span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-tide-600">
          AI
        </span>
      </span>
    </Link>
  );
}
