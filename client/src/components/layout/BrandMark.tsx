import { DocuMindLogo } from "../../brand";

/** App chrome brand lockup — thin wrapper around the shared logo. */
export function BrandMark({ to = "/" }: { to?: string }) {
  return <DocuMindLogo variant="lockup" size="md" to={to} />;
}
