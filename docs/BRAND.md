# Anchova AI — Brand system

Single design language for UI, README screenshots, and portfolio demos.

**Code source of truth:** [`client/src/brand/tokens.ts`](../client/src/brand/tokens.ts)  
**Injected once via:** `<BrandTokens />` in `main.tsx`  
**Logo component:** `<AnchovaLogo />` / `<AnchovaMark />`

Do not hardcode hex colors in feature components — use Tailwind `ink` / `tide` / `ember` / `foam` (backed by CSS vars) or import `colors` from `@/brand`.

---

## Positioning

| | |
|--|--|
| **Name** | Anchova |
| **Product** | Anchova AI |
| **Tagline** | Ask your documents. |
| **Promise** | Private RAG workspace — grounded answers, playbooks, search, evidence packs, grounded campaigns, metered credits |
| **Why us** | Open AI chats and other open agents excel at open-world chat; Anchova is for *your* PDFs with proof, diligence workflows, audit exports, and outreach |
| **Tone** | Calm, precise, intelligent — editorial tech, not neon AI cliché |

Landing must lead with brand, then strategy (`#strategy`), product showcase (`#showcase`), campaigns (`#campaigns`), pricing (`#pricing` Basic/Premium credits), and “why not other open agents?” (`#why`). Auth pages use a split marketing shell (`AuthShell`) — same Tide/Ink/Ember/Foam palette and mesh background.

Avoid: purple gradients, generic robot icons, glassmorphism overload, dark-mode-only defaults.

---

## Logo

### Mark (symbol)

A **folio** (document) in Tide teal on an Ink rounded square, with an **Ember insight node** (crosshair + center) — “document + intelligence.”

Files:

- Component: `AnchovaMark` / `AnchovaLogo`
- Static: `client/public/logo.svg`, `client/public/favicon.svg`

### Lockup

Mark + wordmark **Anchova** (Syne) + small **AI** caption in Tide.

```tsx
import { AnchovaLogo } from "@/brand";

<AnchovaLogo variant="lockup" size="md" to="/" />
<AnchovaLogo variant="mark" size="sm" to={null} />
```

| Variant | Use |
|---------|-----|
| `mark` | Favicon-scale, compact nav, loading |
| `wordmark` | Text-only contexts |
| `lockup` | Default header / landing |

| Size | Use |
|------|-----|
| `sm` | Dense chrome |
| `md` | App header (default) |
| `lg` | Auth panels |
| `hero` | Marketing hero if needed |

Clear space: ≥ 1/4 of mark width around the lockup. Don’t recolor the mark off-palette.

---

## Color palette

### Brand

| Token | Hex | Role |
|-------|-----|------|
| Ink 950 | `#07111A` | Deepest text / contrast |
| Ink 900 | `#0B1A24` | Primary surfaces (buttons, mark bg) |
| Ink 800–600 | … | Borders, secondary text |
| Foam 50–200 | `#F4FAFB`… | Page / paper backgrounds |
| Tide 500 | `#0F948C` | Primary accent (links, success, logo folio) |
| Tide 600–700 | … | Accent text / hover |
| Ember 400–500 | `#E8A25B` / `#D9893A` | Secondary accent (insight, warnings) |

### Semantic

| Token | Use |
|-------|-----|
| `--av-danger` | Errors, destructive |
| `--av-success` | Ready / success (aligned with Tide) |
| `--av-warning` | Processing / caution (aligned with Ember) |

### CSS variables

Injected by `<BrandTokens />`, e.g. `--av-tide-500`, `--av-ink-900`. Tailwind maps `bg-tide-500` → `var(--av-tide-500)`.

---

## Typography

| Role | Family | Use |
|------|--------|-----|
| Display | **Syne** | Brand name, page titles |
| Body | **DM Sans** | UI, forms, chat |

Weights: 500–800 for display; 400–700 for body.

---

## Motion

- `float` — hero mock card presence  
- Page / list enter: short fade-up (Framer Motion)  
- Prefer 2–3 intentional motions; no perpetual glow pulses  

---

## Do / Don’t

**Do**

- Lead the first viewport with the **Anchova** lockup as a hero-level brand signal  
- Keep one dominant Tide accent + Ember sparingly  
- Share tokens via `brand/tokens.ts`  

**Don’t**

- Introduce a second primary accent (e.g. purple)  
- Put detached promo badges over hero media  
- Fork a second color file in features  

---

## Checklist for new UI

1. Import colors from `@/brand` or use Tailwind token classes  
2. Use `<AnchovaLogo />` instead of custom lettermarks  
3. Update `tokens.ts` first if the palette must change — then rebuild  
