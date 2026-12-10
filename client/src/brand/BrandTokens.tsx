import { cssVariablesBlock } from "./tokens";

/**
 * Injects brand CSS custom properties once at the app root.
 * All Tailwind brand colors and shared UI should consume these vars —
 * do not duplicate hex values in feature components.
 */
export function BrandTokens() {
  return (
    <style id="documind-brand-tokens">{`:root {\n${cssVariablesBlock()}\n}`}</style>
  );
}
