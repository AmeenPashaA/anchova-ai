# DocuMind AI — Demo walkthrough (interviews)

Use this script for LinkedIn videos, portfolio demos, and interviews.  
Sample PDFs live in [`samples/`](../samples/).

## Prep (2 minutes)

```bash
npm run db:apply
npm run db:generate
npm run seed:demo         # demo@documind.local / DemoPass123!
npm run dev               # API must be up before the next step
npm run seed:demo-data    # realistic corpus + campaigns + admin companions
npm run db:backup         # optional dated dump
```

Open http://localhost:5173/login with [`DEMO-CREDENTIALS.md`](DEMO-CREDENTIALS.md), or register a fresh user.

## Script (8–10 minutes)

### 1. Positioning (30s)

Landing page → Product showcase → Campaigns → **Pricing (Basic 3 / Premium 15)** → “Why not just ChatGPT or Grok?”  
Say: *DocuMind is private RAG for workplace PDFs — grounded answers, refusals, diligence, campaigns, and a clear credit wallet.*

### 2. Upload corpus (1 min)

Library → upload all three:

| File | Role |
|------|------|
| `samples/acme-msa-v1.pdf` | Older vendor MSA |
| `samples/acme-msa-v2.pdf` | Newer vendor MSA |
| `samples/contoso-employee-handbook.pdf` | HR policy |

Wait until each is **Ready**. Pin the two MSAs; favorite the handbook; auto-tag one.

### 3. Grounded chat + Strict mode (2 min)

Open **acme-msa-v2**:

1. Show summary / structured insights  
2. Ask: `What is the refund window for enterprise plans?` → citations + confidence  
3. Ask something absent: `What is Contoso’s cafeteria menu?` with **Strict mode ON** → refusal  
4. Run **Glossary**, **PII scan**, **Red flags**, open **Chunks**  
5. Bookmark the refund answer; export chat **MD** or **HTML**

### 4. Playbook diligence (2 min)

**Playbooks** → Legal contract review on `acme-msa-v2` → show grounded Q&A grid.  
Optional: create a custom playbook with 2 questions and run it.

### 5. Compare versions (1.5 min)

**Compare** → A=`acme-msa-v1`, B=`acme-msa-v2` → use template **Refund / credit windows** or **Notice periods**.  
Highlight labeled evidence and confidence.

### 6. Workspace intelligence (2 min)

1. **Search** — semantic: `breach notification`  
2. Switch to **keyword**; optionally scope to a **Collection** (create “Vendor MSAs”, add v1+v2)  
3. **Intelligence** — deadlines / obligations / parties  
4. **Evidence** — build pack for MSA v2 → download JSON  
5. **Dashboard** + **Activity** — readiness chart, grounding meters, pins, audit trail  
6. **Billing** — credit chip in nav → Basic vs Premium, cost legend, demo top-up/upgrade  
7. **Profile** — avatar upload or initials fallback

### 7. Grounded Campaigns (optional, 1–2 min)

**Campaigns** → Brand kit → add recipient → create campaign from MSA → prompt (e.g. refund window announce) → **Compose with RAG** → generate section image → Preview → Send (logs without SMTP; live if Resend/SMTP set). Note compose spends credits.

### 8. Close (30s)

Swagger http://localhost:4000/api/docs · GitHub modules · schema via `sqlScripts/`

## Talking points

- Private corpus + ownership vs pasting into public chat  
- Distance gate / Strict mode = anti-hallucination product choice  
- Confidence is explainable (retrieval + citations), not a fake logit  
- Playbooks / compare / evidence packs = real ops/legal workflows  
- Campaigns = document-grounded marketing, not a Mailchimp clone  
- Credits = honest AI metering (Basic 3 / Premium 15); same product surface

## Sample questions cheat sheet

- `What is the refund window for enterprise plans?`  
- `How do notice periods differ between these MSAs?`  
- `What breach notification timeline is required?`  
- `What PTO entitlements are described?`  
- `Who are the contracting parties and governing law?`
