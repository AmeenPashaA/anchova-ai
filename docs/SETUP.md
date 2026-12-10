# Local setup

## 1. PostgreSQL + pgvector (required once)

This project uses **local PostgreSQL only** (no Docker / Neon / Supabase).

In a normal terminal (so `sudo` can prompt for your password):

```bash
cd ~/documind-ai
bash scripts/setup-postgres.sh
```

Verify:

```bash
psql "postgresql://documind:documind_dev@127.0.0.1:5432/documind" \
  -c "SELECT extname FROM pg_extension WHERE extname = 'vector';"
```

## 2. OpenRouter key

1. Create a key at https://openrouter.ai/keys  
2. Put it in `server/.env` as `OPENROUTER_API_KEY`  
3. Optionally change `OPENROUTER_CHAT_MODEL` / `OPENROUTER_EMBEDDING_MODEL`

## 3. App install

```bash
cp server/.env.example server/.env   # if you don't have .env yet
npm install
cd server && npx prisma migrate deploy && npx prisma generate && cd ..
npm run dev
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `sudo: a password is required` | Run `setup-postgres.sh` in your own terminal |
| `relation does not exist` | Run `npx prisma migrate deploy` in `server/` |
| Embeddings fail | Check `OPENROUTER_API_KEY` and model names |
| Empty PDF text | Use a text-based PDF (not scanned images) |
