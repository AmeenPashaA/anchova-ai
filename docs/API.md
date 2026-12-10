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

List the authenticated user’s documents.

### POST `/api/documents`

`multipart/form-data` with field `file` (PDF).

### GET `/api/documents/:id`

### DELETE `/api/documents/:id`

## Chat

### GET `/api/documents/:id/messages`

### POST `/api/documents/:id/chat`

```json
{ "question": "What is the refund policy?" }
```

Response includes `userMessage` and `assistantMessage` (with `citations`).

## Health

### GET `/api/health`
