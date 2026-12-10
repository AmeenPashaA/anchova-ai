# API documentation

Swagger: http://localhost:4000/api/docs

## New / expanded (v1.3)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/dashboard` | Workspace stats |
| GET | `/api/hubs/intelligence` | Parties/obligations/risks/deadlines/red flags |
| GET/POST/DELETE | `/api/collections` | Collections |
| POST/DELETE | `/api/collections/:id/documents` | Add/remove docs |
| GET/POST/DELETE | `/api/custom-playbooks` | User playbooks |
| POST | `/api/custom-playbooks/:id/run` | Run custom playbook |
| GET | `/api/activity` | Activity feed |
| GET | `/api/activity/questions` | Recent questions |
| GET/POST/DELETE | `/api/saved-searches` | Saved searches |
| POST | `/api/search` | `{ query, mode, collectionId? }` |
| POST | `/api/documents/bulk-update` | Bulk favorite/pin/tag |
| POST | `/api/documents/bulk-delete` | Bulk delete |
| POST | `/api/documents/:id/open` | Track last opened |
| GET | `/api/documents/:id/chunks` | Chunk explorer |
| POST | `/api/documents/:id/auto-tag` | LLM tags |
| POST | `/api/documents/:id/red-flags` | Red-flag scan |
| PATCH | `/api/documents/:id` | tags / favorite / **pin** / title |
| POST | `/api/documents/:id/messages/:messageId/regenerate` | Regenerate answer |
| GET | `/api/compare/templates` | Compare question presets |

Auth, documents CRUD, chat stream, playbooks, bookmarks, evidence, deadlines — see Swagger.
