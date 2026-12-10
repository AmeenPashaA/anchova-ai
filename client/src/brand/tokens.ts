/**
 * DocuMind AI — single source of truth for brand tokens.
 * Import this module (or use CSS vars injected by <BrandTokens />) everywhere.
 * Do not hardcode hex values in components.
 */

export const brand = {
  name: "DocuMind",
  product: "DocuMind AI",
  tagline: "Ask your documents.",
  description:
    "Private RAG workspace for workplace PDFs — grounded answers, diligence playbooks, evidence packs, grounded campaigns, and metered Basic/Premium credits. Not another open-web chatbot.",
} as const;

/** Core palette — Tide (insight) + Ink (authority) + Ember (warmth) + Foam (paper) */
export const colors = {
  ink: {
    950: "#07111A",
    900: "#0B1A24",
    800: "#123041",
    700: "#1A4156",
    600: "#24556E",
  },
  foam: {
    50: "#F4FAFB",
    100: "#E7F4F6",
    200: "#CFE8EC",
    300: "#A9D5DB",
  },
  tide: {
    300: "#5EC8C4",
    400: "#2DB5AE",
    500: "#0F948C",
    600: "#0C7A74",
    700: "#0A5F5B",
  },
  ember: {
    300: "#F0B87A",
    400: "#E8A25B",
    500: "#D9893A",
    600: "#B86E28",
  },
  semantic: {
    danger: "#C44536",
    dangerSoft: "#FCECEC",
    success: "#0F948C",
    successSoft: "#E6F6F5",
    warning: "#D9893A",
    warningSoft: "#FFF4E8",
  },
} as const;

export const typography = {
  display: '"Syne", sans-serif',
  sans: '"DM Sans", sans-serif',
} as const;

export const radii = {
  sm: "0.5rem",
  md: "0.75rem",
  lg: "1rem",
  xl: "1.25rem",
  "2xl": "1.5rem",
} as const;

export const shadows = {
  soft: "0 20px 60px -30px rgba(7, 17, 26, 0.45)",
  glow: "0 0 0 1px rgba(15, 148, 140, 0.25), 0 18px 40px -24px rgba(15, 148, 140, 0.55)",
} as const;

/** Flat map for CSS custom properties */
export function toCssVariables(): Record<string, string> {
  return {
    "--dm-ink-950": colors.ink[950],
    "--dm-ink-900": colors.ink[900],
    "--dm-ink-800": colors.ink[800],
    "--dm-ink-700": colors.ink[700],
    "--dm-ink-600": colors.ink[600],
    "--dm-foam-50": colors.foam[50],
    "--dm-foam-100": colors.foam[100],
    "--dm-foam-200": colors.foam[200],
    "--dm-foam-300": colors.foam[300],
    "--dm-tide-300": colors.tide[300],
    "--dm-tide-400": colors.tide[400],
    "--dm-tide-500": colors.tide[500],
    "--dm-tide-600": colors.tide[600],
    "--dm-tide-700": colors.tide[700],
    "--dm-ember-300": colors.ember[300],
    "--dm-ember-400": colors.ember[400],
    "--dm-ember-500": colors.ember[500],
    "--dm-ember-600": colors.ember[600],
    "--dm-danger": colors.semantic.danger,
    "--dm-danger-soft": colors.semantic.dangerSoft,
    "--dm-success": colors.semantic.success,
    "--dm-success-soft": colors.semantic.successSoft,
    "--dm-warning": colors.semantic.warning,
    "--dm-warning-soft": colors.semantic.warningSoft,
    "--dm-font-display": typography.display,
    "--dm-font-sans": typography.sans,
    "--dm-shadow-soft": shadows.soft,
    "--dm-shadow-glow": shadows.glow,
    "--dm-radius-md": radii.md,
    "--dm-radius-xl": radii.xl,
    "--dm-radius-2xl": radii["2xl"],
  };
}

export function cssVariablesBlock(): string {
  const vars = toCssVariables();
  return Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join("\n");
}
