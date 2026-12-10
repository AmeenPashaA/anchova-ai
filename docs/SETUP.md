# Local setup

## Verified local stack (this machine)

| Item | Value |
|------|--------|
| PostgreSQL | **19** cluster `main` on `127.0.0.1:5432` |
| Extension | **pgvector** `0.8.7` (`CREATE EXTENSION vector`) |
| Database | `documind` |
| App role | `documind` / password `documind_dev` |
| `DATABASE_URL` | `postgresql://documind:documind_dev@127.0.0.1:5432/documind?schema=public` |
| Schema | `sqlScripts/` → `"SchemaVersion"` (baseline **1–6**); Prisma Client from `schema.prisma` |

If Postgres was stopped: `sudo systemctl start postgresql`

## 1. PostgreSQL + pgvector (required once)

This project uses **local PostgreSQL only** (no Docker / Neon / Supabase).

In a normal terminal (so `sudo` can prompt for your password):

```bash
cd ~/documind-ai
bash scripts/setup-postgres.sh
```

The script installs the distro `postgresql` metapackage and the matching `postgresql-N-pgvector` for the online cluster.

Verify:

```bash
pg_lsclusters
psql "postgresql://documind:documind_dev@127.0.0.1:5432/documind" \
  -c "SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';"
psql "postgresql://documind:documind_dev@127.0.0.1:5432/documind" \
  -c 'SELECT version, author, "appliedAt" FROM "SchemaVersion" ORDER BY version;'
```

## 2. Environment file

Keep `server/.env.example` in the repo as the template. **Copy it and use that copy as `.env`** — the server loads `server/.env`, not the example:

```bash
cp server/.env.example server/.env
```

Then edit **`server/.env`**:

1. Create a key at https://openrouter.ai/keys  
2. Set `OPENROUTER_API_KEY` in `server/.env`  
3. Optionally change `OPENROUTER_CHAT_MODEL` / `OPENROUTER_EMBEDDING_MODEL`  
4. Change `JWT_SECRET` for anything beyond local play  
5. Optionally tune RAG: `RAG_TOP_K`, `RAG_MAX_DISTANCE` (strict gate), `RAG_STRICT_DEFAULT`

Do not rename or delete `.env.example`. Do not commit `.env`.

Optional client overrides (usually not needed — Vite proxies `/api`):

```bash
cp client/.env.example client/.env
```

## 3. App install

```bash
npm install
npm run db:apply          # sqlScripts → SchemaVersion (must succeed)
npm run db:generate       # Prisma Client
npm run dev
```

Schema discipline: [`docs/SQL-Schema-Changes.md`](SQL-Schema-Changes.md) · [`sqlScripts/README_VERSIONING.md`](../sqlScripts/README_VERSIONING.md)

## Demo samples

Interview walkthrough: [`DEMO.md`](DEMO.md)  
Sample PDFs: [`samples/`](../samples/)

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `Connection refused` on `:5432` | `sudo systemctl start postgresql` then re-check `pg_lsclusters` |
| `sudo: a password is required` | Run `setup-postgres.sh` in your own terminal |
| `extension "vector" is not available` | Install matching package, e.g. `sudo apt install postgresql-19-pgvector` |
| `SchemaVersion mismatch` / apply fails | Fix DB or scripts; do not skip versions. See `sqlScripts/README_VERSIONING.md` |
| `relation does not exist` | Run `npm run db:apply` from repo root |
| Embeddings fail | Check `OPENROUTER_API_KEY` in `server/.env` (not the example) |
| Empty PDF text | Use a text-based PDF (not scanned images) |
