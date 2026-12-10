# AGENTS.md — DocuMind AI

Guidance for AI coding agents working in this repository.

## Project purpose

Portfolio-grade **Full Stack + RAG workspace**: private PDF intelligence with grounded answers, diligence playbooks, intelligence hubs, collections, dashboard, search, evidence packs, and activity audit — differentiated from open-world ChatGPT/Grok chat.

## Stack (locked)

| Layer | Choice |
|-------|--------|
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS |
| Backend | Node.js + Express + TypeScript |
| ORM | Prisma Client (`schema.prisma` kept in sync) |
| DB | Local PostgreSQL + pgvector |
| Schema deploy | Numbered `sqlScripts/` + `"SchemaVersion"` via `npm run db:apply` |
| Auth | JWT + bcrypt |
| Validation | Zod |
| AI | OpenRouter (OpenAI-compatible) + LangChain |
| Uploads | Multer |
| API docs | Swagger / OpenAPI |

**Do not** introduce Docker, Neon, Supabase, or cloud DB providers unless the user explicitly asks.

## Architecture rules

1. **Feature modules** under `server/src/modules/<feature>/` with `*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.schema.ts`.
2. Controllers stay thin; business logic lives in services.
3. Central error handling via `AppError` + `errorHandler` middleware — never leak stack traces to clients in production.
4. Validate every request body/query/params with Zod.
5. No hardcoded secrets — env only (`server/.env`).
6. Frontend: feature folders under `client/src/features/`; shared UI in `client/src/components/ui/`.
7. Prefer meaningful names over comments; comment only non-obvious RAG/vector logic.
8. **Schema changes:** add `sqlScripts/NNNNN.sql` (next = `MAX(version)+1`), update `server/prisma/schema.prisma` in the same change, apply with `npm run db:apply`. Never ad-hoc `ALTER` on servers. See `docs/SQL-Schema-Changes.md`.
9. **Brand:** use `client/src/brand` (`tokens.ts`, `<BrandTokens />`, `<DocuMindLogo />`). No hardcoded hex in features. See `docs/BRAND.md`.
10. **Docs sync:** when behavior/API/schema changes, update `docs/` + README + Swagger annotations in the same change.

## RAG pipeline (do not break)

1. Upload PDF → store file → extract text (`pdf-parse`)
2. Chunk → embed via OpenRouter embeddings model
3. Persist chunks + vectors in PostgreSQL (`vector` column)
4. Generate summary + structured insights (parties / deadlines / obligations / risks)
5. Question → embed → cosine similarity (`<=>`) scoped to document
6. **Grounding gate** (`RAG_MAX_DISTANCE`); Strict mode refuses weak hits
7. Top-k chunks → LLM prompt → answer + citations + confidence + retrievalMeta
8. Persist chat messages (or CompareExchange / PlaybookRun / EvidencePack)

## Environment

- `DATABASE_URL` — local Postgres connection string
- `JWT_SECRET` — strong random string
- `OPENROUTER_API_KEY` — required for embeddings + chat
- `OPENROUTER_CHAT_MODEL` / `OPENROUTER_EMBEDDING_MODEL` — defaults in `.env.example`
- `RAG_TOP_K` / `RAG_MAX_DISTANCE` / `RAG_STRICT_DEFAULT` — retrieval quality knobs

## Commands

```bash
bash scripts/setup-postgres.sh   # once, needs sudo
cp server/.env.example server/.env   # keep the example; use the copy as .env
# edit server/.env with real secrets (not the example file)
npm install
npm run db:apply                 # versioned sqlScripts → SchemaVersion
npm run db:generate -w server    # Prisma Client only
npm run dev
```

## Out of scope (unless asked)

Multi-file shared chat threads, admin RBAC, realtime collab, analytics, mobile app, payments.
