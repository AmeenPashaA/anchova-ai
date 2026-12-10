# Architecture

## Modules

| Area | Routes |
|------|--------|
| Dashboard | `/api/dashboard` |
| Hubs | `/api/hubs/intelligence` |
| Collections | `/api/collections` |
| Custom playbooks | `/api/custom-playbooks` |
| Activity | `/api/activity`, `/api/activity/questions` |
| Saved searches | `/api/saved-searches` |
| Documents | upload, meta, glossary, sensitivity, red-flags, auto-tag, chunks, open, bulk |
| Chat | ask / stream / feedback / regenerate |
| Compare | list / templates / create |
| Search | semantic / keyword / collection-scoped |
| Playbooks / Bookmarks / Evidence / Deadlines | as before |

## Schema v6

Document: `isPinned`, `lastOpenedAt`, `redFlags`, `healthScore`  
New tables: `Collection`, `CollectionDocument`, `CustomPlaybook`, `ActivityEvent`, `SavedSearch`

## RAG knobs

`RAG_TOP_K`, `RAG_MAX_DISTANCE`, `RAG_STRICT_DEFAULT`
