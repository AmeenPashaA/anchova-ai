# High-level code patterns

DocuMind follows a strict module layout so the repo stays interview-explainable.

## Backend (`server/src`)

```
modules/<feature>/
  *.routes.ts      → mount paths + Swagger + validate()
  *.controller.ts  → thin HTTP adaptors
  *.service.ts     → business logic + AppError
  *.schema.ts      → Zod request contracts

services/          → shared RAG/PDF/embed/grounding (no HTTP)
middleware/        → auth, validate, errorHandler
utils/             → AppError, asyncHandler, logger, jwt, password
config/            → env, prisma, swagger
```

### Rules

1. Controllers never talk to Prisma/OpenRouter directly — services do.  
2. Every mutating/query body uses Zod via `validate(schema)`.  
3. Failures throw `AppError` (expected) or are logged then wrapped.  
4. Clients never receive stack traces in production (`errorHandler`).  
5. Prefer `logger` over `console.*` — writes `logs/documind-YYYY-MM-DD.log`.  
6. Schema changes: `sqlScripts/NNNNN.sql` + `schema.prisma` + `npm run db:apply`.

## Frontend (`client/src`)

```
pages/             → route screens
components/ui/     → primitives
components/layout/ → AppShell, AuthShell, BrandMark
features/auth/     → AuthContext
brand/             → tokens + logo (no hardcoded hex in features)
lib/               → api client, errors, password helpers
```

### UI + CRUD rules

1. Lucide icons on nav, page eyebrows, primary/destructive actions, and empty states — see [`UI-CONVENTIONS.md`](./UI-CONVENTIONS.md).  
2. User-owned resources expose Create + Read + Delete in the UI when the API supports them; Update when the product needs rename/edit.  
3. Aggregates (dashboard, intelligence hub, activity) stay read-only.  
4. New features: API module + Zod + UI controls + docs in the same change.  
5. Grounded Campaigns reuse RAG retrieve/compose helpers; email send must log `CampaignSendLog` even when no provider is configured.

## RAG path (do not break)

Upload → extract → chunk → embed → store → insights →  
question embed → similarity → grounding gate → LLM → citations/confidence → persist.

## Ops scripts

| Command | Purpose |
|---------|---------|
| `npm run db:apply` | Versioned schema |
| `npm run db:backup` | Dated dump → `dbBackups/` |
| `npm run seed:demo` | Demo login user |
| `npm run db:generate` | Prisma Client |
