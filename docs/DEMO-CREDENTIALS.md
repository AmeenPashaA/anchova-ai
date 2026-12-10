# Demo credentials (local portfolio)

**Not production secrets.** Safe to use for interview demos on a local machine.

| Field | Value |
|-------|--------|
| Email | `demo@documind.local` |
| Password | `DemoPass123!` |
| Name | Avery Cole (after `seed:demo-data`) |

## Seed / refresh

```bash
npm run seed:demo          # login user only
npm run seed:demo-data     # full workspace dataset (API must be running)
```

`seed:demo` is idempotent and resets the demo password.  
`seed:demo-data` uploads sample PDFs, then fills collections, chat, playbooks, evidence, campaigns, activity, and companion users for the Admin panel.

## Login

1. `npm run dev`  
2. http://localhost:5173/login  
3. Use the credentials above  

Or register any new account — demo user is optional convenience.

Operator admin is separate: put your email in `ADMIN_EMAILS` (`server/.env`), register/login that account, then open `/app/admin`. The demo user stays `USER` unless listed there.

## Sample PDFs

Upload from [`samples/`](../samples/) after login. Walkthrough: [`DEMO.md`](DEMO.md).
