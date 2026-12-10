# API documentation

Swagger: http://localhost:4000/api/docs  
Auth: `Authorization: Bearer <jwt>`

## Core

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/auth/register` | Signup |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user (`avatarUrl`, `role`, `plan`, `creditBalance`) |
| PATCH | `/api/auth/me` | Update name; optional password change |
| POST | `/api/auth/me/avatar` | Upload avatar (`multipart` field `avatar`) |
| DELETE | `/api/auth/me/avatar` | Remove avatar |
| GET/POST | `/api/documents` | List / upload PDF |
| PATCH | `/api/documents/:id` | tags / favorite / pin / title |
| DELETE | `/api/documents/:id` | Delete |
| POST | `/api/documents/bulk-update` | Bulk favorite/pin/tag |
| POST | `/api/documents/bulk-delete` | Bulk delete |
| POST | `/api/documents/:id/retry` | Re-index |
| POST | `/api/documents/:id/insights` | Regenerate insights |
| POST | `/api/documents/:id/glossary` | Glossary extract |
| POST | `/api/documents/:id/sensitivity` | PII scan |
| POST | `/api/documents/:id/red-flags` | Red-flag scan |
| POST | `/api/documents/:id/auto-tag` | LLM tags |
| POST | `/api/documents/:id/open` | Track last opened |
| GET | `/api/documents/:id/chunks` | Chunk explorer |
| GET/POST | `/api/documents/:id/notes` | Notes list / create |
| DELETE | `/api/documents/:id/notes/:noteId` | Delete note |
| GET | `/api/documents/:id/messages` | Chat history |
| POST | `/api/documents/:id/chat` | Ask (JSON) |
| POST | `/api/documents/:id/chat/stream` | Ask (SSE) |
| POST | `/api/documents/:id/messages/:messageId/feedback` | Feedback |
| POST | `/api/documents/:id/messages/:messageId/regenerate` | Regenerate |

## Admin (operator)

Requires `User.role = ADMIN`. Bootstrap: comma-separated `ADMIN_EMAILS` in `server/.env` **promotes** matching accounts on register/login/`/auth/me` (idempotent; does not demote if removed from the list). Soft-disable sets `disabledAt` — login and all `requireAuth` routes return `401` `ACCOUNT_DISABLED` (cannot disable yourself). Negative `creditDelta` that would go below zero returns `400` `CREDIT_OVERDRAFT`.

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/admin/users` | List/search users (`q`, `plan`, `role`, `disabled`, page) |
| GET | `/api/admin/users/:id` | Detail + recent credit ledger + counts |
| PATCH | `/api/admin/users/:id` | `{ name?, plan?, creditDelta? }` |
| POST | `/api/admin/users/:id/disable` | Soft-disable (not self) |
| POST | `/api/admin/users/:id/enable` | Re-enable |

## Billing (credits)

Plans: **BASIC** (3 starter credits) · **PREMIUM** (included pool 15). Demo upgrade/top-up only — no Stripe yet.

Billable AI actions return `402` with `code: INSUFFICIENT_CREDITS` when the wallet is short. Failed OpenRouter work refunds via ledger.

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/billing/me` | Plan, balance, cost table, top-up packs |
| GET | `/api/billing/ledger` | Recent credit ledger |
| POST | `/api/billing/upgrade` | Demo upgrade → Premium (grant up to 15 once) |
| POST | `/api/billing/top-up` | Demo top-up (Basic +3 / Premium +15) |

## Workspace

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/dashboard` | Stats / readiness / 7-day activity series / grounding meters / pins |
| GET | `/api/hubs/intelligence` | Parties / obligations / risks / deadlines / red flags |
| GET/POST | `/api/collections` | List / create collections |
| PATCH/DELETE | `/api/collections/:id` | Rename/update / delete collection |
| POST/DELETE | `/api/collections/:id/documents` | Collection membership |
| POST | `/api/search` | Semantic or keyword search (`mode`, `collectionId?`) |
| GET/POST/DELETE | `/api/saved-searches` | Saved searches |
| GET | `/api/playbooks` | Built-in catalog |
| GET | `/api/playbooks/runs` | Run history |
| POST | `/api/playbooks/run` | Run built-in playbook |
| GET/POST/DELETE | `/api/custom-playbooks` | User playbooks |
| POST | `/api/custom-playbooks/:id/run` | Run custom |
| GET/POST | `/api/compare` | Compare history / create |
| GET | `/api/compare/templates` | Compare question presets |
| GET/POST/DELETE | `/api/bookmarks` | Saved answers |
| GET/POST | `/api/evidence-packs` | List / create evidence packs |
| GET/DELETE | `/api/evidence-packs/:id` | Get / delete evidence pack |
| GET | `/api/activity` | Activity feed |
| GET | `/api/activity/questions` | Recent questions |
| GET/PUT | `/api/brand-kit` | Grounded campaigns brand kit |
| POST | `/api/brand-kit/logo` | Upload brand logo |
| GET/POST | `/api/recipients` | List / add recipients |
| POST | `/api/recipients/bulk` | CSV bulk import (`email,name,tags`) |
| POST | `/api/recipients/bulk-delete` | Bulk delete recipients |
| DELETE | `/api/recipients/:id` | Delete recipient |
| GET/POST | `/api/campaigns` | List / create campaigns |
| GET/PATCH/DELETE | `/api/campaigns/:id` | Campaign CRUD |
| POST | `/api/campaigns/:id/compose` | RAG-compose multi-section email |
| POST | `/api/campaigns/:id/generate-image` | Section image (OpenRouter or SVG) |
| GET | `/api/campaigns/:id/preview` | HTML preview |
| POST | `/api/campaigns/:id/send` | Resend/SMTP if configured, else log |
| GET | `/api/health` | Health |

Errors: `{ success: false, message, code?, details? }` via central `errorHandler`.
