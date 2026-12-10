# DocuMind AI

**Private document intelligence** — upload workplace PDFs, ask in plain English, get **grounded** answers with citations, confidence, structured insights, and two-doc policy compare.

Built as a portfolio / interview showcase for **Full Stack + RAG** skills.

> **Why not ChatGPT / Grok?** Those products win at open-world chat. DocuMind wins when the answer must come from *your* contract or handbook — with a distance gate, evidence scores, and refusals instead of invented clauses.

| Layer | Stack |
|-------|--------|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, Framer Motion |
| Backend | Node.js, Express, TypeScript, Zod, Multer |
| Data | Local PostgreSQL + **pgvector**, Prisma Client |
| Schema | Versioned `sqlScripts/` + `"SchemaVersion"` (`npm run db:apply`) |
| Auth | JWT + bcrypt |
| AI | OpenRouter (OpenAI-compatible) + LangChain |
| Docs | Swagger UI at `/api/docs` |

## Features

- Signup / login with JWT
- PDF upload, list, delete, **retry / re-index**
- Text extraction → chunking → embeddings (pgvector)
- **Streaming RAG** with source citations
- **Strict mode** — refuse weak retrieval (anti-hallucination)
- **Confidence + retrieval diagnostics** on every answer
- **Executive summary + suggested questions**
- **Structured insights** — parties, deadlines, obligations, risks
- **Compare two documents** — agreements vs differences with labeled evidence
- **Answer feedback** (helpful / not helpful)
- Library **search + status filters**
- Copy answer / **export chat as Markdown**
- Per-document chat history
- Brand system + responsive UI
- Versioned `sqlScripts/` schema + Prisma Client

## Prerequisites

- Node.js **20+**
- Local **PostgreSQL** + **pgvector** (no Docker / Neon / Supabase)

### One-time database setup (Ubuntu)

```bash
bash scripts/setup-postgres.sh
```

This installs packages via `apt`, creates role/db `documind` / `documind_dev`, and enables the `vector` extension.

Default connection string:

```
postgresql://documind:documind_dev@127.0.0.1:5432/documind?schema=public
```

## Quick start

```bash
# 1) Database (once)
bash scripts/setup-postgres.sh

# 2) Env — keep .env.example in the repo; copy it and use the copy as .env
cp server/.env.example server/.env
# Edit server/.env (not the example) — set OPENROUTER_API_KEY and JWT_SECRET

# 3) Install + apply versioned schema + generate Prisma Client
npm install
npm run db:apply
npm run db:generate

# 4) Run API + UI
npm run dev
```

Schema changes use numbered SQL under [`sqlScripts/`](sqlScripts/) — see [`docs/SQL-Schema-Changes.md`](docs/SQL-Schema-Changes.md).

- UI: http://localhost:5173  
- API: http://localhost:4000  
- Swagger: http://localhost:4000/api/docs  

Get an OpenRouter key at [openrouter.ai/keys](https://openrouter.ai/keys).

## Project structure

```
documind-ai/
├── client/                 # React UI
├── server/                 # Express API + Prisma Client
│   ├── prisma/             # schema.prisma (keep in sync with SQL)
│   └── src/modules/        # auth | documents | chat | compare | health
├── sqlScripts/             # Versioned DDL + apply-schema.js
├── docs/                   # Scope, architecture, API, brand, SQL
├── scripts/setup-postgres.sh
└── uploads/                # Local PDFs (gitignored)
```

See [AGENTS.md](AGENTS.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/PROJECT_SCOPE.md](docs/PROJECT_SCOPE.md), [docs/BRAND.md](docs/BRAND.md), and [docs/SQL-Schema-Changes.md](docs/SQL-Schema-Changes.md).

## API overview

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/auth/register` | No |
| POST | `/api/auth/login` | No |
| GET | `/api/auth/me` | Yes |
| GET/POST | `/api/documents` | Yes |
| GET/DELETE | `/api/documents/:id` | Yes |
| POST | `/api/documents/:id/retry` | Yes |
| POST | `/api/documents/:id/insights` | Yes |
| GET | `/api/documents/:id/messages` | Yes |
| POST | `/api/documents/:id/chat` | Yes |
| POST | `/api/documents/:id/chat/stream` | Yes |
| GET/POST | `/api/compare` | Yes |
| GET | `/api/health` | No |

## Environment

Keep `server/.env.example` as the shared template. **Copy it and use the copy as `.env`** (the app reads `.env`, not the example file):

```bash
cp server/.env.example server/.env
# optional client overrides:
# cp client/.env.example client/.env
```

Edit **`server/.env`** only — never put real secrets in the example file, and never commit `.env`.

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Local Postgres |
| `JWT_SECRET` | Token signing |
| `OPENROUTER_API_KEY` | Embeddings + chat |
| `OPENROUTER_CHAT_MODEL` | Default `openai/gpt-4o-mini` |
| `OPENROUTER_EMBEDDING_MODEL` | Default `openai/text-embedding-3-small` |
| `RAG_TOP_K` | Chunks retrieved per question |
| `RAG_MAX_DISTANCE` | Cosine distance ceiling for Strict mode |
| `RAG_STRICT_DEFAULT` | Default Strict mode (`true` / `false`) |

## Demo script (interviews)

1. Register a user  
2. Upload a short text PDF → wait for **Ready**  
3. Show **structured insights** (parties / deadlines / risks)  
4. Ask a specific question → show **citations + confidence**  
5. Toggle **Strict mode** and ask something absent from the PDF → show refusal  
6. Upload a second policy → **Compare** notice periods / refunds  
7. Open Swagger and walk through modules  

## License

MIT — portfolio use encouraged.
