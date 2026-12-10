# AGENTS.md — Anchova AI

Guidance for AI coding agents working in this repository.

## Project purpose

Portfolio **Full Stack + RAG workspace**: private PDF intelligence with grounded answers, playbooks, hubs, collections, evidence packs, grounded marketing campaigns, and Basic/Premium credits — differentiated from open-world AI chat and other open agents. Landing should stay in sync when product surface expands.

## Stack (locked)

React 18 + Vite + TS + Tailwind · Express + Zod · Prisma Client · local PostgreSQL + pgvector · `sqlScripts/` · JWT · OpenRouter · Multer · Swagger  

No Docker / Neon / Supabase unless explicitly requested.

## Patterns

Follow [`docs/CODE-PATTERNS.md`](docs/CODE-PATTERNS.md) and [`docs/UI-CONVENTIONS.md`](docs/UI-CONVENTIONS.md):

1. Modules: `routes → controller → service → schema`  
2. Thin controllers; logic in services  
3. `AppError` + `errorHandler` — no stack leaks in production  
4. Zod on every request  
5. Secrets only in `server/.env`  
6. Brand via `client/src/brand`  
7. Schema: numbered `sqlScripts/` + `schema.prisma`; `npm run db:apply`  
8. Docs sync in the same change  
9. Prefer `logger` (files under `logs/`) over raw `console.*`  
10. Comment only non-obvious RAG/vector/ops logic  
11. Lucide icons on nav, eyebrows, primary actions, empty states  
12. Proper CRUD in UI for user-owned resources (API delete/update must be wired)  

## RAG pipeline (do not break)

Upload → extract → chunk → embed → store → insights →  
embed question → similarity → grounding gate → LLM → citations/confidence → persist  

## Commands

```bash
bash scripts/setup-postgres.sh
cp server/.env.example server/.env
npm install && npm run db:apply && npm run db:generate
npm run seed:demo
npm run db:backup
npm run dev
```

## Grounded Campaigns

Marketing layer synced to RAG: brand kit → recipients (CSV) → multi-section templates → compose from a READY PDF → preview/send (Resend/SMTP or send-log). See `docs/UI-CONVENTIONS.md` and `docs/PROJECT_SCOPE.md`.

## Billing / credits

Basic (3) / Premium (15) wallet + ledger. Meter billable AI via `billing/credits.service` (`withCredits` / `assertAndConsume`). Demo upgrade & top-up only — no Stripe unless asked.

## Operator admin

`ADMIN_EMAILS` in `server/.env` promotes those accounts to `User.role = ADMIN`. UI `/app/admin` + `/api/admin/*`. Soft-disable via `disabledAt`. Not full org RBAC.

## Out of scope (unless asked)

Shared multi-doc chat threads, full multi-role RBAC, realtime collab, ESP open/click analytics, drip sequences, mobile, live payment providers.
