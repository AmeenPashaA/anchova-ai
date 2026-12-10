# Schema versioning (`sqlScripts/`)

Canonical deploy path for database DDL/DML. **Source of truth for “what’s applied” = `"SchemaVersion"`**, not git history alone.

```
Repo sqlScripts/  ──(apply-schema.js)──►  PostgreSQL "SchemaVersion"
        ▲                                      │
        │                                      ▼
   same MR / commit                    app code expects that schema
```

## Pieces

| Piece | Role |
|-------|------|
| `NNNNN.sql` | One numbered migration per logical change |
| `TEMPLATE.sql` | Copy this for every new script |
| `"SchemaVersion"` | Append-only log of applied versions |
| `"CheckSchemaVersion"(n)` | Fails unless DB is exactly at `n - 1` |
| `apply-schema.js` | Deploy runner: apply all pending scripts in order |

Naming: **5-digit, zero-padded, no gaps** — `00001.sql`, `00002.sql`, …

## What each script must do

```sql
CALL "CheckSchemaVersion"(N);   -- current MAX must be N-1  (skip only for 00001 bootstrap)
START TRANSACTION;
-- … DDL/DML …
INSERT INTO "SchemaVersion" (version, author, reason) VALUES (N, email, issue-url);
COMMIT;
```

- One script = one logical change, tied to one issue/MR when you have one.
- Ship **SQL + app code** (+ update `server/prisma/schema.prisma` if models change) in the **same commit/MR**.
- Next number = `SELECT MAX(version) FROM "SchemaVersion"` **+ 1** (never hardcode “latest” in docs).

## How `apply-schema.js` works

After `server/.env` exists (same `DATABASE_URL` as the app), **before** app restart:

1. Connect with app DB credentials  
2. Read `MAX(version)` from `"SchemaVersion"` (treat missing table as `0`)  
3. Find `*.sql` whose number is greater than current (ignore `TEMPLATE.sql`)  
4. Require consecutive `current+1`, `current+2`, … — **gaps fail**  
5. Reject files that use client-only `DELIMITER`  
6. Run each file (multi-statement)  
7. Confirm final `MAX(version)` matches the last applied script  
8. On any error → **exit 1** → do not restart the app  

```bash
# from repo root
node sqlScripts/apply-schema.js
# or
npm run db:apply
```

### Deploy order

1. Sync code + `sqlScripts/`  
2. Install deps  
3. Ensure env (`server/.env`)  
4. **`node sqlScripts/apply-schema.js`** ← must succeed  
5. `npx prisma generate` (client types)  
6. Restart API / UI  

### Local developer flow

1. `SELECT MAX(version) FROM "SchemaVersion";`  
2. `cp sqlScripts/TEMPLATE.sql sqlScripts/00NNN.sql`  
3. Fill version, email, issue URL, and SQL  
4. Prefer applying via `npm run db:apply` so sequencing is checked  
5. Keep Prisma schema in lockstep if columns/models change  
6. Same MR/commit: SQL + code  

This portfolio repo **allows** local apply when you intentionally own that risk. Prefer the runner over pasting fragments ad-hoc.

## Hard rules

| Rule | Why |
|------|-----|
| Append-only `"SchemaVersion"` | Audit trail; never UPDATE/DELETE old rows |
| Strict sequence (no gaps) | Avoids half-deployed environments |
| Fail loud on mismatch | Better than silent drift |
| DDL caveat | Some DDL may auto-commit; a mid-script failure can leave objects without a version row — fix manually, don’t skip the version |
| No `DELIMITER` | Client syntax ≠ driver SQL |
| One MR: SQL + code | Never deploy code that needs a column that isn’t applied yet |
| Prisma Client ≠ migrator | `schema.prisma` describes models; **sqlScripts** applies DDL. Do not use `prisma migrate` for new production changes |

## Current baseline

| Version | Script | Meaning |
|---------|--------|---------|
| 1 | `00001.sql` | `"SchemaVersion"` + `"CheckSchemaVersion"` |
| 2 | `00002.sql` | App tables + pgvector embedding column |
| 3 | `00003.sql` | Document summary/suggestions + answer feedback |
| 4 | `00004.sql` | Confidence / retrieval meta / structured insights / `CompareExchange` |
| 5 | `00005.sql` | Tags/favorites, glossary, sensitivity, notes, bookmarks, playbooks, evidence packs |
| 6 | `00006.sql` | Collections, custom playbooks, pins, red flags, activity, saved searches |

Next script number: run `SELECT MAX(version) + 1 FROM "SchemaVersion";`
