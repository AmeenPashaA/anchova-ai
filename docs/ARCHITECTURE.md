# Architecture

## High-level flow

```mermaid
flowchart TD
  upload[User uploads PDF] --> extract[Extract text]
  extract --> chunk[Split into chunks]
  chunk --> embed[Generate embeddings via OpenRouter]
  embed --> store[Store chunks + vectors in Postgres]
  ask[User asks question] --> qEmbed[Embed question]
  qEmbed --> search[pgvector similarity search]
  search --> llm[LLM with retrieved context]
  llm --> answer[Answer + citations]
  answer --> history[Save chat history]
```

## Monorepo layout

```
documind-ai/
├── client/                 # Vite React TypeScript UI
│   └── src/
│       ├── components/     # Shared UI + layout
│       ├── features/       # auth, documents, chat
│       ├── lib/            # api client, utils
│       └── styles/
├── server/                 # Express TypeScript API
│   ├── prisma/
│   └── src/
│       ├── modules/        # auth | documents | chat | health
│       ├── middleware/
│       ├── services/       # pdf, chunk, embedding, rag
│       └── config/
├── docs/                   # Scope, architecture, SQL-Schema-Changes
├── sqlScripts/             # Versioned DDL + apply-schema.js
├── scripts/setup-postgres.sh
└── uploads/                # Local PDF storage (gitignored)
```

Schema deploy uses numbered `sqlScripts/` before app restart (`npm run db:apply`). Prisma Client is generated from `server/prisma/schema.prisma` and must stay aligned with SQL.

## Data model (simplified)

- **User** — email, passwordHash, name
- **Document** — owner, filename, status (`PROCESSING` | `READY` | `FAILED`), pageCount
- **Chunk** — documentId, content, pageNumber, embedding (`vector(1536)`)
- **ChatMessage** — documentId, role (`user` | `assistant`), content, citations JSON

## API surface (REST)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/auth/register` | No | Signup |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/documents` | Yes | List docs |
| POST | `/api/documents` | Yes | Upload PDF |
| GET | `/api/documents/:id` | Yes | Doc detail |
| DELETE | `/api/documents/:id` | Yes | Delete doc + chunks |
| GET | `/api/documents/:id/messages` | Yes | Chat history |
| POST | `/api/documents/:id/chat` | Yes | Ask question |
| GET | `/api/health` | No | Health check |
| GET | `/api/docs` | No | Swagger UI |

## Security notes

- Passwords hashed with bcrypt  
- JWT Bearer on protected routes  
- Document ownership checks on every document/chat route  
- File type/size limits on Multer  
- Zod validation on inputs  
- Secrets only in `.env`
