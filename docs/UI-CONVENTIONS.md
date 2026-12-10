# UI conventions

Rules for DocuMind client work. Agents and humans should follow these going forward.

## Icons (Lucide)

Use **lucide-react** only — no ad-hoc SVG icons in feature pages unless they live under `client/src/brand`.

| Surface | Rule |
|---------|------|
| App nav | **Primary** bar stays short (Home, Library, Search, Playbooks, Compare, Campaigns). Put secondary tools under **More**. Every link still has a Lucide icon. |
| Page header | Eyebrow row: icon + uppercase label (`text-tide-700`) above the `h1` |
| Primary actions | Buttons that create/run/upload/search include a leading icon |
| Destructive actions | Prefer `Trash2` / `X` with `aria-label` when icon-only |
| Empty states | Icon + one short sentence inside `surface` — never bare text |
| Landing marketing | Strategy / showcase / campaigns / **pricing** / pipeline / contrast blocks use tinted icon squares (`bg-tide-500/10 text-tide-700`). Keep Basic vs Premium honest (same features; wallet size differs). |
| Showcase images | Product screenshots may lead; still pair captions with a Lucide icon |

Do **not** mix emoji into workspace chrome. Prefer brand tokens for color — no hardcoded hex in pages.

## Feedback (toast + confirm) — don’t irritate

- Use **sonner** via `notifySuccess` / `notifyError` from `client/src/lib/feedback.ts`.
- Toast **errors** always; toast **success** only for milestones (upload, compose, send, delete, login). Skip routine saves, renames, preview, add-to-list, logout.
- Cap visible toasts (≤2) and keep duration short (~2.5s).
- Use **SweetAlert2** `confirmAction()` for destructive / irreversible actions only — not for logout.
- Never raw `window.confirm` / `alert`. Keep ErrorBanner for inline form errors.
- Dashboard: few primary actions + quiet “Also” links — don’t mirror every module as a big card.

## Interaction polish

| Class | Use |
|-------|-----|
| `surface-interactive` | Linked / clickable cards (lift + tide border on hover) |
| `icon-btn` | Pin / trash / rename icon chrome |
| `chip` / `chip-active` | Filters and segmented controls |
| `link-quiet` | Inline text links |

Buttons use short ease-out transitions + light `active:scale`. Prefer `title` tooltips on icon-only controls.

## Charts (workspace)

Use lightweight SVG helpers in `client/src/components/ui/charts.tsx` (`DonutChart`, `SparkBars`, `Meter`) — **no heavy chart library** unless product asks.

Only chart what operators need:

| Surface | Chart | Why |
|---------|-------|-----|
| Dashboard | Corpus readiness donut | READY / PROCESSING / FAILED at a glance |
| Dashboard | 7-day activity bars | Engagement pulse from `/api/dashboard` |
| Dashboard | Grounding meters | Grounded rate, confidence, doc health |
| Intelligence | Signal mix donut | Deadlines / risks / parties rollup |

Do not decorate empty screens with fake charts.

## Page layout pattern

```tsx
<p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-tide-700">
  <SomeIcon className="h-3.5 w-3.5" />
  Eyebrow label
</p>
<h1 className="font-display text-4xl font-700 tracking-tight text-ink-950">Title</h1>
<p className="mt-2 text-sm text-ink-700/75">One supporting sentence.</p>
```

## CRUD in the UI

If an API supports create / read / update / delete for a user-owned resource, the matching page must expose it (or document why not in `docs/API.md`).

| Resource | UI home | Expected controls |
|----------|---------|-------------------|
| Documents | Library | Upload, list, rename, tag, favorite/pin, delete, bulk |
| Collections | Collections | Create, rename, delete, add/remove documents |
| Notes | Chat | Add, list, delete |
| Bookmarks | Chat + Bookmarks | Create, list, delete |
| Saved searches | Search | Save, replay, delete |
| Custom playbooks | Playbooks | Create, select, run, delete |
| Evidence packs | Evidence (+ Chat) | Create, list/get, download, delete |
| Brand kit | Campaigns (Brand tab) | Upsert + logo upload |
| Recipients | Campaigns (Recipients tab) | Add, CSV bulk, delete |
| Campaigns | Campaigns + editor | Create, compose, edit sections, preview, send/log, delete |
| Profile | Profile (nav avatar) | Edit name, upload/remove avatar, optional password |
| Billing | Billing (nav credit chip) | Plan cards, balance, cost legend, demo upgrade/top-up, ledger |
| Admin | Admin (nav, ADMIN only) | User list/search, plan, credit adjust, disable/enable |
| Hubs / dashboard / activity | Read-only aggregates | No CRUD by design |

### Avatar

Use `UserAvatar` everywhere the signed-in person appears (nav, profile). If `avatarUrl` is missing, show **initials** from the display name; if name is empty, show a Lucide `UserRound` dummy. Do not invent remote placeholder image URLs.

### Credits

Show plan + balance in the app header (link to `/app/billing`). On `402 INSUFFICIENT_CREDITS`, toast once and point users to Billing. Do not invent per-feature paywalls beyond the shared wallet.

When adding a new entity: ship **routes → controller → service → schema**, Swagger notes, `docs/API.md`, and UI create + list + delete at minimum (update when the product needs it).

## Brand

See [`BRAND.md`](./BRAND.md). Tokens and logos live in `client/src/brand`.
