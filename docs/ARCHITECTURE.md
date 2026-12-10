# Architecture

## Pattern

See [`CODE-PATTERNS.md`](CODE-PATTERNS.md) — routes → controller → service → schema; shared RAG in `services/`.  
UI icons + CRUD expectations: [`UI-CONVENTIONS.md`](UI-CONVENTIONS.md).

## Flow

```mermaid
flowchart TD
  upload[Upload PDF] --> extract[Extract + chunk]
  extract --> embed[OpenRouter embeddings]
  embed --> store[Postgres + pgvector]
  store --> insights[Summary + structured insights]
  ask[Chat / playbook / search] --> qEmbed[Embed query]
  qEmbed --> search[Similarity / keyword]
  search --> gate[Grounding gate]
  gate -->|pass| llm[LLM + citations]
  gate -->|fail + strict| refuse[Refuse]
  llm --> persist[Messages / runs / evidence]
```

## Cross-cutting

| Concern | Implementation |
|---------|----------------|
| Errors | `AppError` + `errorHandler` (no stack leak in prod) |
| Logs | `utils/logger.ts` → `logs/documind-YYYY-MM-DD.log` |
| Schema | `sqlScripts/` + `"SchemaVersion"` (current **7**) |
| Backups | `npm run db:backup` → `dbBackups/documind-<stamp>.sql` |
| Demo user | `npm run seed:demo` — see `DEMO-CREDENTIALS.md` |

## Module map

Auth · Documents · Notes · Chat · Compare · Search · Dashboard · Hubs · Collections · Playbooks · Custom playbooks · Bookmarks · Evidence · Activity · Saved searches · Brand kit · Recipients · Campaigns · Health
