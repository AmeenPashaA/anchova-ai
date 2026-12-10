# Database backups

Dated SQL dumps produced by:

```bash
npm run db:backup
# → dbBackups/documind-YYYYMMDD-HHMMSS.sql
# → dbBackups/documind-latest.sql
```

Restore (destructive — replaces public schema data carefully):

```bash
psql "$DATABASE_URL" -f dbBackups/documind-latest.sql
```

Dump files are **gitignored**. Keep this folder + README in the repo.
