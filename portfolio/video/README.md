# DocuMind walkthrough videos

**Structure:** explain first → then live module walkthrough  
**Voice:** male Edge TTS (`en-US-ChristopherNeural`)  
**Data:** seeded Avery Cole corpus  

## Outputs (both kept)

| File | Size | Notes |
|------|------|--------|
| `documind-walkthrough.mp4` | 1920×1080 | Original full-HD |
| `documind-walkthrough-1440x900.mp4` | 1440×900 | Denser framing (matches stills) · detailed · ≤10 min |

## Chapters

1. **Explain** — problem, product, RAG pipeline, vs ChatGPT, credits  
2. **Walkthrough** — login → dashboard → library → document → chat → search → compare → intelligence/playbooks → evidence/collections → campaigns → editor → billing → close  

## Regenerate

```bash
npm run dev
npm run seed:demo-data          # if needed
npm run portfolio:video         # 1080p (overwrites that file only)
npm run portfolio:video:1440    # 1440×900 (separate file)
```

Optional: `DEMO_VOICE=en-US-GuyNeural npm run portfolio:video:1440`
