# DocuMind AI — Demo walkthrough (interviews)

Use this script for LinkedIn videos, portfolio demos, and interviews.  
Sample PDFs live in [`samples/`](../samples/).

## Prep (2 minutes)

```bash
npm run db:apply
npm run db:generate
npm run dev
```

Open http://localhost:5173 → **Register** a fresh user.

## Script (8–10 minutes)

### 1. Positioning (30s)

Landing page → “Why not just ChatGPT or Grok?”  
Say: *DocuMind is private RAG for workplace PDFs — grounded answers, refusals, diligence workflows.*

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
5. **Dashboard** + **Activity** — pins, stats, audit trail

### 7. Close (30s)

Swagger http://localhost:4000/api/docs · GitHub modules · schema via `sqlScripts/`

## Talking points

- Private corpus + ownership vs pasting into public chat  
- Distance gate / Strict mode = anti-hallucination product choice  
- Confidence is explainable (retrieval + citations), not a fake logit  
- Playbooks / compare / evidence packs = real ops/legal workflows  

## Sample questions cheat sheet

- `What is the refund window for enterprise plans?`  
- `How do notice periods differ between these MSAs?`  
- `What breach notification timeline is required?`  
- `What PTO entitlements are described?`  
- `Who are the contracting parties and governing law?`
