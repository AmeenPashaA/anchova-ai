# AGENTS.md — DocuMind AI

Guidance for AI coding agents working in this repository.

## Project purpose

Portfolio-grade **Full Stack + RAG** app: upload PDFs, ask questions in natural language, get answers with source citations via OpenRouter + pgvector.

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

## RAG pipeline (do not break)

1. Upload PDF → store file → extract text (`pdf-parse`)
2. Chunk → embed via OpenRouter embeddings model
3. Persist chunks + vectors in PostgreSQL (`vector` column)
4. Question → embed → cosine similarity (`<=>`) scoped to document
5. Top-k chunks → LLM prompt → answer + citations
6. Persist chat messages

## Environment

- `DATABASE_URL` — local Postgres connection string
- `JWT_SECRET` — strong random string
- `OPENROUTER_API_KEY` — required for embeddings + chat
- `OPENROUTER_CHAT_MODEL` / `OPENROUTER_EMBEDDING_MODEL` — defaults in `.env.example`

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

Multi-file chat, admin RBAC, realtime collab, analytics, mobile app, payments.
