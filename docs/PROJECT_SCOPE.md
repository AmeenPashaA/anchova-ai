# DocuMind AI — Project Scope (v1.1)

## Overview

Private document intelligence platform. Users upload workplace PDFs and ask questions in plain English. Retrieval-Augmented Generation (RAG) returns **grounded** answers with source citations, confidence scores, structured insights, and optional two-document policy compare.

**Audience:** Portfolio / LinkedIn / interview showcase  
**Target role signal:** Full Stack + AI / Tech Lead

## Why this vs ChatGPT / Grok?

General assistants optimize for open-world chat. DocuMind optimizes for **your** corpus:

| Gap in general chat | DocuMind answer |
|---------------------|-----------------|
| No private file store | Per-user PDF library + ownership checks |
| Weak provenance | Inline citations + evidence excerpts + relevance |
| Hallucinated clauses | Strict mode distance gate → refuse weak matches |
| Paste-and-pray workflow | Auto summary + parties / deadlines / obligations / risks |
| One doc at a time in paste | Compare two READY PDFs with labeled A/B evidence |

## Problem

Professionals waste time hunting facts in long contracts, handbooks, and policies. Pasting into a public chatbot risks leakage and invents missing clauses. DocuMind focuses on: **upload → index → ask with proof → compare**.

## In scope (v1.1)

- JWT signup / login
- PDF upload, list, delete, **retry / re-index**
- Text extraction, chunking, embeddings
- Vector store: PostgreSQL + pgvector (local)
- RAG Q&A with source citations
- **Streaming answers (SSE)**
- **Strict mode** (distance gate / anti-hallucination)
- **Confidence score + retrieval diagnostics**
- **Executive summary + suggested questions**
- **Structured insights** (parties, deadlines, obligations, risks)
- **Compare two documents** (agreements vs differences)
- **Answer feedback** (helpful / not helpful)
- **Library search + status filters**
- **Copy answer / export chat Markdown**
- Chat history per document
- Responsive UI, loading/error states
- Versioned `sqlScripts/` + Prisma Client, env-based config
- README + Swagger API docs (kept in sync)

## Out of scope

- Multi-document chat in one thread (compare is intentional A/B, not a shared thread)
- Admin / RBAC
- Real-time collaboration
- Full analytics dashboard
- Mobile apps
- Payments
- Docker / Neon / Supabase (local Postgres only for now)

## Modules

| Module | Responsibility |
|--------|----------------|
| Auth | Register, login, JWT-protected routes |
| Documents | Upload, store, list, delete, retry, insights |
| Processing | Extract + clean + chunk text |
| Embedding | OpenRouter embeddings |
| Vector store | pgvector similarity search |
| Grounding | Distance gate, confidence, retrieval meta |
| Chat / RAG | Retrieve + LLM answer + citations + stream |
| Compare | Two-doc grounded RAG + history |
| Chat history | Persist / load conversations |
| Frontend | Landing differentiators, library, chat, compare |

## Success criteria

1. Upload a PDF and ask a question; answer is relevant and cites sources  
2. Strict mode refuses weak retrieval instead of inventing content  
3. Structured insights surface parties / deadlines / obligations / risks  
4. Compare two READY PDFs on one question with labeled evidence  
5. Code is modular and interview-explainable; docs match behavior  
6. Demo via local run or screenshots/video  

## Schema versions (app baseline)

| Version | Meaning |
|---------|---------|
| 1–2 | Bootstrap + core tables + pgvector |
| 3 | Summary / suggestions / feedback |
| 4 | Confidence / retrieval meta / structured insights / CompareExchange |

## Future (optional)

Multi-doc workspace threads, OCR for scanned PDFs, shareable audit packs, custom domain deploy.
