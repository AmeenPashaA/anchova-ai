# Anchova AI — Project Scope (v1.5)

## Overview

Private document intelligence **workspace**. Upload workplace PDFs; get grounded RAG answers, diligence playbooks, cross-document intelligence hubs, collections, audit evidence, **grounded marketing campaigns**, profile/avatar, and **Basic/Premium credit metering** — differentiated from open-world AI chat and other open agents. Landing marketing covers product + campaigns + pricing.

## Why vs other open agents?

Private corpus · citations + confidence · strict refusals · structured diligence · collections · evidence packs · activity audit.

## Feature inventory (30+)

### Core RAG
Grounded streaming chat, strict mode, confidence, citations, structured insights, two-doc compare, compare templates, answer regenerate, HTML/MD export.

### First 10 value modules
Semantic search, role playbooks, deadline radar, glossary, PII scan, tags/favorites, notes, bookmarks, evidence packs, role templates.

### Next 20 value modules
1. Workspace dashboard  
2. Collections / folders  
3. Intelligence hub (parties / deadlines)  
4. Obligations register  
5. Risks register  
6. Red-flag LLM scan + health score  
7. Custom playbooks  
8. Auto-tag  
9. Chunk explorer  
10. Keyword search mode  
11. Collection-scoped search  
12. Saved searches  
13. Recent questions feed  
14. Activity audit trail  
15. Pin to dashboard  
16. Last-opened tracking  
17. Bulk favorite / delete  
18. Answer regenerate API  
19. Compare question templates  
20. Chat HTML export  

### Grounded Campaigns (marketing layer)

Brand kit (logo, colors, footer) · recipients CRUD + CSV bulk · multi-section templates (hero / left image / right image / CTA) · RAG compose from a READY PDF · section image assist (OpenRouter or SVG placeholder) · HTML preview · send via Resend/SMTP when configured, otherwise send-log for demos.

### Billing (credits integration)

Two plans only: **Basic** (3 starter credits) and **Premium** (15 included pool). Wallet + `CreditLedger` meter OpenRouter-heavy actions (ingest, chat, compare, playbooks, campaigns, semantic search, LLM scans). Demo upgrade / top-up endpoints — Stripe not wired yet.

### Operator admin

Thin console for the portfolio operator (`ADMIN_EMAILS` → `User.role = ADMIN`): list users, set plan, adjust credits, soft-disable/enable. Not multi-tenant RBAC.

## Schema versions

1–2 core · 3 summary/feedback · 4 confidence/compare · 5 tags/playbooks/evidence · 6 collections/custom playbooks/pins/red flags/activity/saved searches · 7 grounded campaigns · 8 profile avatar · 9 Basic/Premium credits · **10 operator admin role + disabledAt**

## Out of scope

Shared multi-doc chat threads, full multi-role RBAC, realtime collab, mobile, live payment providers (Stripe/etc.), Docker/Neon/Supabase, ESP analytics (opens/clicks), drip sequences, A/B tests.
