# Application logs

The API writes daily files via `server/src/utils/logger.ts`:

```
logs/documind-YYYY-MM-DD.log
```

Log files are **gitignored**. Use them for local debugging of RAG / upload / auth failures.
