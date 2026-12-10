# Local setup

## Verified local stack

| Item | Value |
|------|--------|
| PostgreSQL | Cluster from `pg_lsclusters` on `127.0.0.1:5432` |
| Extension | **pgvector** |
| Database / role | `documind` / `documind_dev` |
| Schema | `sqlScripts/` → `"SchemaVersion"` baseline **1–10** |

## 1. Database (once)

```bash
bash scripts/setup-postgres.sh
```

## 2. Env

```bash
cp server/.env.example server/.env
# set OPENROUTER_API_KEY + JWT_SECRET
# optional: ADMIN_EMAILS=you@example.com  (comma-separated → operator admin)
```

Optional RAG knobs: `RAG_TOP_K`, `RAG_MAX_DISTANCE`, `RAG_STRICT_DEFAULT`.

Operator admin: put your email in `ADMIN_EMAILS`, run `npm run db:apply`, re-login, open `/app/admin`. Promotion is one-way (listed emails become `ADMIN`); removing an email from the list does not demote an existing admin.

## 3. Install + schema + demo user

```bash
npm install
npm run db:apply
npm run db:generate
npm run seed:demo          # demo@documind.local / DemoPass123!
npm run db:backup          # optional dated dump → dbBackups/
npm run dev
```

- UI http://localhost:5173  
- API http://localhost:4000  
- Logs `logs/documind-YYYY-MM-DD.log`  
- Demo creds [`DEMO-CREDENTIALS.md`](DEMO-CREDENTIALS.md)  
- Interview script [`DEMO.md`](DEMO.md)  
- Patterns [`CODE-PATTERNS.md`](CODE-PATTERNS.md)

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Connection refused `:5432` | `sudo systemctl start postgresql` |
| Schema mismatch | Fix scripts; never skip versions |
| Embeddings fail | Check `OPENROUTER_API_KEY` in `server/.env` |
| Empty PDF text | Use text PDFs (`samples/`) |
