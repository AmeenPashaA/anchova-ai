# Database backups

Dated SQL dumps produced by:

```bash
npm run db:backup
# → dbBackups/anchova-YYYYMMDD-HHMMSS.sql
# → dbBackups/anchova-latest.sql
```

Restore (destructive — replaces public schema data carefully):

```bash
psql "$DATABASE_URL" -f dbBackups/anchova-latest.sql
```

Dump files are **gitignored**. Keep this folder + README in the repo.
