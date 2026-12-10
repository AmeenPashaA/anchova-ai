# API documentation

Interactive docs: **http://localhost:4000/api/docs** (Swagger UI).

All protected routes require:

```
Authorization: Bearer <jwt>
```

## Auth

### POST `/api/auth/register`

```json
{ "name": "Alex", "email": "alex@example.com", "password": "password123" }
```

### POST `/api/auth/login`

```json
{ "email": "alex@example.com", "password": "password123" }
```

### GET `/api/auth/me`

Returns the current user.

## Documents

### GET `/api/documents`

List the authenticated user’s documents (includes `summary`, `suggestedQuestions`, `structuredInsights`).

### POST `/api/documents`

`multipart/form-data` with field `file` (PDF).

### GET `/api/documents/:id`

### DELETE `/api/documents/:id`

### POST `/api/documents/:id/retry`

Re-index a document (failed or ready). Clears prior summary / insights until processing completes.

### POST `/api/documents/:id/insights`

Regenerate executive summary, suggested questions, and structured insights for a **READY** document.

## Chat (grounded RAG)

### GET `/api/documents/:id/messages`

### POST `/api/documents/:id/chat`

```json
{ "question": "What is the refund policy?", "strictMode": true }
```

Response includes `userMessage` and `assistantMessage` with:

- `citations` — excerpts + relevance  
- `confidenceScore` — explainable 0–1 product signal  
- `grounded` — whether the distance gate passed  
- `retrievalMeta` — top-k diagnostics (distances, gate, evidence)  
- `strictMode` — whether this turn used the gate  

### POST `/api/documents/:id/chat/stream`

Same body; responds with **SSE** events: `meta` → `token*` → `done` (or `error`).  
`done` includes the full assistant message + confidence / grounding fields.

### POST `/api/documents/:id/messages/:messageId/feedback`

```json
{ "feedback": "helpful" }
```

(`helpful` | `not_helpful`)

## Compare (two-document RAG)

### GET `/api/compare`

Recent compare exchanges for the current user (includes document A/B titles).

### POST `/api/compare`

```json
{
  "documentAId": "clx...",
  "documentBId": "cly...",
  "question": "How do notice periods differ?",
  "strictMode": true
}
```

Both documents must be owned by the user and **READY**.  
Answer cites evidence as `[A1]`, `[B1]`, etc., with confidence + retrieval meta.

## Health

### GET `/api/health`
