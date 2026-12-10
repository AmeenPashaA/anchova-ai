# Prisma in DocuMind AI

- **`schema.prisma`** — ORM model definition for `@prisma/client`  
- **DDL source of truth** — [`sqlScripts/`](../../sqlScripts/) + `"SchemaVersion"`  

After changing models, update **both** `schema.prisma` and a new `sqlScripts/NNNNN.sql` in the same commit, then:

```bash
npm run db:apply
npx prisma generate
```

Do not use `prisma migrate` for new production schema changes. See [`docs/SQL-Schema-Changes.md`](../../docs/SQL-Schema-Changes.md).
