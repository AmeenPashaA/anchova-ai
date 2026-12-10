# SQL schema changes (DocuMind AI)

This project uses the **numbered `sqlScripts/` + `"SchemaVersion"`** pattern so every deployable commit keeps **app code and DB schema in lockstep**. No ad-hoc `ALTER` on servers.

Full operator guide: [`sqlScripts/README_VERSIONING.md`](../sqlScripts/README_VERSIONING.md).

## Mental model

```
Repo sqlScripts/  ──(CI / npm run db:apply)──►  PostgreSQL "SchemaVersion"
        ▲                                            │
        │                                            ▼
   same commit / MR                          app (+ Prisma Client) expects that schema
```

- **Applied truth** = rows in `"SchemaVersion"`  
- **Repo truth** = `sqlScripts/NNNNN.sql` files  
- **ORM truth** = `server/prisma/schema.prisma` (must match SQL; used for `prisma generate` only)

## Adding a change

1. Check current version:

```sql
SELECT MAX(version) FROM "SchemaVersion";
```

2. Copy the template:

```bash
cp sqlScripts/TEMPLATE.sql sqlScripts/00NNN.sql   # NNN = MAX+1, five digits
```

3. Edit the script: `CALL "CheckSchemaVersion"(N);` → transaction → DDL → `INSERT` version → `COMMIT`.

4. Update `server/prisma/schema.prisma` if models/fields changed.

5. Apply:

```bash
npm run db:apply
cd server && npx prisma generate
```

6. Ship **SQL + Prisma schema + app code** together.

## Apply command

```bash
npm run db:apply
```

Uses `DATABASE_URL` from `server/.env`. Exit code `1` on failure — **do not restart** the API until it succeeds.

## Prisma note

Historical Prisma migration files under `server/prisma/migrations/` document the original bootstrap. **New schema changes go through `sqlScripts/` only.** Keep using:

- `npx prisma generate` — regenerate Client after `schema.prisma` edits  
- Do **not** rely on `prisma migrate deploy` for ongoing deploys  

## Applied baseline (this repo)

| Version | Script | Notes |
|---------|--------|-------|
| 1 | `00001.sql` | SchemaVersion bootstrap |
| 2 | `00002.sql` | Core app tables + pgvector |
| 3 | `00003.sql` | Summary / suggestions / feedback |
| 4 | `00004.sql` | Confidence, retrievalMeta, structuredInsights, CompareExchange |
| 5 | `00005.sql` | Tags/favorites, glossary, sensitivity, notes, bookmarks, playbooks, evidence |
| 6 | `00006.sql` | Collections, custom playbooks, pins, red flags, activity, saved searches |
| 7 | `00007.sql` | Grounded campaigns |
| 8 | `00008.sql` | Profile avatar |
| 9 | `00009.sql` | Basic/Premium credits + ledger |
| 10 | `00010.sql` | Operator admin: `User.role` + `disabledAt` |

## Checklist before merge / push

- [ ] Script number = `MAX(version)+1` with no gaps on disk  
- [ ] `CheckSchemaVersion(N)` + version `INSERT` present  
- [ ] `schema.prisma` updated if needed  
- [ ] App code compatible with the new schema  
- [ ] Docs (`docs/`, README) updated if API/behavior changed  
- [ ] `npm run db:apply` succeeded on a test DB  
