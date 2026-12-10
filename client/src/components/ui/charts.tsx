import { cn } from "../../lib/cn";

export type ChartSlice = {
  key: string;
  label: string;
  value: number;
  /** CSS color — prefer brand vars */
  color: string;
};

type DonutProps = {
  slices: ChartSlice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  className?: string;
};

/** Lightweight SVG donut — no chart library. */
export function DonutChart({
  slices,
  size = 148,
  thickness = 16,
  centerLabel,
  centerValue,
  className,
}: DonutProps) {
  const sum = slices.reduce((n, s) => n + s.value, 0);
  const total = sum || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const inner = Math.max(0, size - thickness * 2 - 8);

  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0"
        aria-hidden
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="color-mix(in srgb, var(--dm-ink-800) 12%, transparent)"
          strokeWidth={thickness}
        />
        {sum > 0
          ? slices.map((slice) => {
              const len = (slice.value / total) * c;
              const dash = `${len} ${c - len}`;
              const el = (
                <circle
                  key={slice.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={thickness}
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  className="transition-all duration-500 ease-out"
                />
              );
              offset += len;
              return el;
            })
          : null}
      </svg>
      {(centerValue || centerLabel) && (
        <div
          className="pointer-events-none relative z-[1] flex flex-col items-center justify-center gap-0.5 text-center"
          style={{ width: inner, maxWidth: inner }}
        >
          {centerValue ? (
            <p className="font-display text-2xl font-700 leading-none tabular-nums text-ink-800">
              {centerValue}
            </p>
          ) : null}
          {centerLabel ? (
            <p className="text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-ink-700/60">
              {centerLabel}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

type SparkBarsProps = {
  points: Array<{ label: string; value: number }>;
  className?: string;
  height?: number;
};

/** 7-day activity bars. */
export function SparkBars({ points, className, height = 88 }: SparkBarsProps) {
  const max = Math.max(1, ...points.map((p) => p.value));

  return (
    <div className={cn("flex items-end gap-1.5", className)} style={{ height }}>
      {points.map((p) => {
        const pct = p.value === 0 ? 8 : Math.max((p.value / max) * 100, 10);
        return (
          <div key={p.label} className="group flex h-full min-w-0 flex-1 flex-col justify-end gap-1.5">
            <div className="relative flex flex-1 items-end">
              <div
                className="w-full rounded-t-md bg-tide-500/80 transition duration-300 group-hover:bg-tide-500"
                style={{ height: `${pct}%` }}
                title={`${p.label}: ${p.value}`}
              />
            </div>
            <span className="text-center text-[10px] font-semibold uppercase tracking-wider text-ink-700/45">
              {p.label.slice(0, 2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

type MeterProps = {
  label: string;
  value: number | null;
  hint?: string;
  className?: string;
};

/** Horizontal meter 0–100%. */
export function Meter({ label, value, hint, className }: MeterProps) {
  const pct = value == null ? 0 : Math.round(Math.min(1, Math.max(0, value)) * 100);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-700/55">
          {label}
        </p>
        <p className="font-display text-lg font-700 tabular-nums text-ink-950">
          {value == null ? "—" : `${pct}%`}
        </p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-ink-900/5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-tide-500 to-tide-400 transition-all duration-500 ease-out"
          style={{ width: `${value == null ? 0 : pct}%` }}
        />
      </div>
      {hint ? <p className="text-xs text-ink-700/55">{hint}</p> : null}
    </div>
  );
}
