# Architecture

## High-level flow

```mermaid
flowchart TD
  upload[User uploads PDF] --> extract[Extract text]
  extract --> chunk[Split into chunks]
  chunk --> embed[Generate embeddings via OpenRouter]
  embed --> store[Store chunks + vectors in Postgres]
  store --> insights[Summary + structured insights]
  ask[User asks question] --> qEmbed[Embed question]
  qEmbed --> search[pgvector similarity search]
  search --> gate[Grounding distance gate]
  gate -->|pass| llm[LLM with retrieved context]
  gate -->|fail + strict| refuse[Refuse with low confidence]
  llm --> answer[Answer + citations + confidence]
  answer --> history[Save chat history]
  compare[Compare two docs] --> dual[Retrieve A + B]
  dual --> gate
```

## Differentiation layer (vs general chatbots)

1. **Private corpus** — embeddings and chunks are scoped to the owner’s documents  
2. **Grounding gate** — `RAG_MAX_DISTANCE` filters weak cosine matches; Strict mode refuses  
3. **Explainable confidence** — retrieval quality + citation density (not a fake model probability)  
4. **Structured radar** — parties / deadlines / obligations / risks extracted at index time  
5. **Compare** — dual retrieval with `[A1]` / `[B1]` style evidence labels  

## Monorepo layout

```
documind-ai/
├── client/                 # Vite React TypeScript UI
│   └── src/
│       ├── brand/          # tokens, logo, BrandTokens
│       ├── components/     # Shared UI + layout
│       ├── features/       # auth
│       ├── lib/            # api client, streamChat, utils
│       ├── pages/          # Landing, Library, Chat, Compare
│       └── styles/
├── server/                 # Express TypeScript API
│   ├── prisma/
│   └── src/
│       ├── modules/        # auth | documents | chat | compare | health
│       ├── middleware/
│       ├── services/       # pdf, chunk, embedding, vector, rag, grounding, insights
│       └── config/
├── docs/                   # Scope, architecture, API, brand, SQL
├── sqlScripts/             # Versioned DDL + apply-schema.js
├── scripts/setup-postgres.sh
└── uploads/                # Local PDF storage (gitignored)
```

Schema deploy uses numbered `sqlScripts/` before app restart (`npm run db:apply`). Prisma Client is generated from `server/prisma/schema.prisma` and must stay aligned with SQL.

## Data model (simplified)

- **User** — email, passwordHash, name  
- **Document** — owner, filename, status (`PROCESSING` | `READY` | `FAILED`), pageCount, summary, suggestedQuestions, **structuredInsights**  
- **DocumentChunk** — documentId, content, pageNumber, embedding (`vector(1536)`)  
- **ChatMessage** — role, content, citations, feedback, **confidenceScore**, **grounded**, **retrievalMeta**, **strictMode**  
- **CompareExchange** — userId, documentA/B, question, answer, citations, confidence, retrievalMeta  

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
| POST | `/api/documents/:id/retry` | Yes | Re-index |
| POST | `/api/documents/:id/insights` | Yes | Regenerate insights |
| GET | `/api/documents/:id/messages` | Yes | Chat history |
| POST | `/api/documents/:id/chat` | Yes | Ask (JSON) |
| POST | `/api/documents/:id/chat/stream` | Yes | Ask (SSE) |
| POST | `/api/documents/:id/messages/:messageId/feedback` | Yes | Feedback |
| GET | `/api/compare` | Yes | Recent compares |
| POST | `/api/compare` | Yes | Compare two docs |
| GET | `/api/health` | No | Health check |
| GET | `/api/docs` | No | Swagger UI |

## RAG env knobs

| Variable | Role |
|----------|------|
| `RAG_TOP_K` | Chunks retrieved per question |
| `RAG_MAX_DISTANCE` | Cosine distance ceiling for the grounding gate |
| `RAG_STRICT_DEFAULT` | Default Strict mode for chat |

## Security notes

- Passwords hashed with bcrypt  
- JWT Bearer on protected routes  
- Document ownership checks on every document/chat/compare route  
- File type/size limits on Multer  
- Zod validation on inputs  
- Secrets only in `.env`
