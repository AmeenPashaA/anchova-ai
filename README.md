# DocuMind AI

**Private document intelligence workspace** — grounded RAG, diligence playbooks, intelligence hubs, collections, and audit evidence packs.

> Not another ChatGPT clone. Built for *your* PDFs with proof.

## Stack

| Layer | Choice |
|-------|--------|
| Frontend | React 18, Vite, TypeScript, Tailwind |
| Backend | Node.js, Express, TypeScript, Zod |
| Data | Local PostgreSQL + pgvector, Prisma Client |
| Schema | Versioned `sqlScripts/` (`npm run db:apply`) |
| AI | OpenRouter + LangChain |

## Why this exists

ChatGPT/Grok excel at open-world chat. DocuMind is for private workplace PDFs: retrieval gates, citations, confidence, playbooks, compare, and evidence packs.

## Quick start

```bash
bash scripts/setup-postgres.sh   # once
cp server/.env.example server/.env
# set OPENROUTER_API_KEY + JWT_SECRET in server/.env
npm install
npm run db:apply
npm run db:generate
npm run dev
```

- UI: http://localhost:5173  
- API: http://localhost:4000  
- Swagger: http://localhost:4000/api/docs  

## Demo (interviews)

1. Register a user  
2. Upload the PDFs in [`samples/`](samples/)  
3. Follow [`docs/DEMO.md`](docs/DEMO.md) (chat → playbook → compare → evidence)

## Feature map

Dashboard · Library · Collections · Search · Intelligence · Playbooks · Compare · Bookmarks · Evidence · Activity · grounded chat tools (glossary, PII, red flags, chunks, strict mode)

## Docs

[AGENTS.md](AGENTS.md) · [docs/PROJECT_SCOPE.md](docs/PROJECT_SCOPE.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/API.md](docs/API.md) · [docs/SETUP.md](docs/SETUP.md) · [docs/DEMO.md](docs/DEMO.md) · [docs/BRAND.md](docs/BRAND.md)

## License

MIT
