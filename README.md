# Anchova AI

**Private document intelligence workspace** — grounded RAG, diligence playbooks, intelligence hubs, collections, audit evidence packs, grounded marketing campaigns, and Basic/Premium AI credits.

> Not another open AI chat clone. Built for *your* PDFs with proof.

## Stack

React 18 + Vite + Tailwind · Express + TypeScript · Local PostgreSQL + pgvector · OpenRouter · versioned `sqlScripts/`

## Quick start

```bash
bash scripts/setup-postgres.sh
cp server/.env.example server/.env   # OPENROUTER_API_KEY + JWT_SECRET; optional ADMIN_EMAILS
npm install
npm run db:apply && npm run db:generate
npm run seed:demo                    # demo@anchova.local / DemoPass123!
npm run db:backup                    # dated SQL → dbBackups/
npm run dev
```

| | |
|--|--|
| UI | http://localhost:5173 |
| API / Swagger | http://localhost:4000 · `/api/docs` |
| Demo login | [`docs/DEMO-CREDENTIALS.md`](docs/DEMO-CREDENTIALS.md) |
| Interview script | [`docs/DEMO.md`](docs/DEMO.md) |
| Full demo seed | `npm run seed:demo-data` (API running) |
| Patterns | [`docs/CODE-PATTERNS.md`](docs/CODE-PATTERNS.md) |
| Portfolio assets | [`portfolio/`](portfolio/) — stills + walkthrough videos |
| Logs | `logs/anchova-YYYY-MM-DD.log` |
| Backups | `dbBackups/anchova-<stamp>.sql` |

## Docs

[AGENTS.md](AGENTS.md) · [docs/PROJECT_SCOPE.md](docs/PROJECT_SCOPE.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/API.md](docs/API.md) · [docs/SETUP.md](docs/SETUP.md) · [docs/BRAND.md](docs/BRAND.md) · [docs/SQL-Schema-Changes.md](docs/SQL-Schema-Changes.md) · [docs/UI-CONVENTIONS.md](docs/UI-CONVENTIONS.md)

## License

MIT
