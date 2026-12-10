# DocuMind AI — Project Scope (v1.0)

## Overview

Intelligent document Q&A platform. Users upload PDFs and ask questions in plain English. Retrieval-Augmented Generation (RAG) returns context-aware answers with source citations.

**Audience:** Portfolio / LinkedIn / interview showcase  
**Target role signal:** Full Stack + AI / Tech Lead

## Problem

Professionals waste time hunting facts in long PDFs. Many tools are heavy or omit citations. DocuMind focuses on: upload → ask → cited answer.

## In scope (v1)

- JWT signup / login
- PDF upload, list, delete
- Text extraction, chunking, embeddings
- Vector store: PostgreSQL + pgvector (local)
- RAG Q&A with source citations
- Chat history per document
- Responsive UI, loading/error states
- Prisma migrations, env-based config
- README + Swagger API docs

## Out of scope

- Multi-document chat in one thread
- Admin / RBAC
- Real-time collaboration
- Analytics dashboard
- Mobile apps
- Payments
- Docker / Neon / Supabase (local Postgres only for now)

## Modules

| Module | Responsibility |
|--------|----------------|
| Auth | Register, login, JWT-protected routes |
| Documents | Upload, store, list, delete PDFs |
| Processing | Extract + clean + chunk text |
| Embedding | OpenRouter embeddings |
| Vector store | pgvector similarity search |
| Chat / RAG | Retrieve + LLM answer + citations |
| Chat history | Persist / load conversations |
| Frontend | Auth, library, chat UX |

## Success criteria

1. Upload a PDF and ask a question; answer is relevant and cites sources  
2. Code is modular and interview-explainable  
3. GitHub repo with solid README  
4. Demo via local run or screenshots/video  

## Future (optional)

Streaming responses, multi-doc chat, answer feedback, auto-summary, custom domain deploy.
