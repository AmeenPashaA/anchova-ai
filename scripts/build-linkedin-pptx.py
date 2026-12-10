#!/usr/bin/env python3
"""Build a creative LinkedIn / portfolio PPTX for Anchova AI with project screenshots."""

from __future__ import annotations

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "portfolio" / "linkedin" / "Anchova-AI-LinkedIn.pptx"
SHOTS = ROOT / "portfolio" / "screenshots"

INK = RGBColor(0x07, 0x11, 0x1A)
INK_800 = RGBColor(0x12, 0x30, 0x41)
FOAM = RGBColor(0xF4, 0xFA, 0xFB)
FOAM_100 = RGBColor(0xE7, 0xF4, 0xF6)
TIDE = RGBColor(0x0F, 0x94, 0x8C)
TIDE_400 = RGBColor(0x2D, 0xB5, 0xAE)
EMBER = RGBColor(0xD9, 0x89, 0x3A)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
MUTED = RGBColor(0x4A, 0x6A, 0x7A)

W = Inches(13.333)
H = Inches(7.5)


def set_run(run, *, size=18, bold=False, color=INK, name="Calibri"):
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.name = name


def add_textbox(slide, left, top, width, height, text, *, size=18, bold=False, color=INK, align=PP_ALIGN.LEFT, font="Calibri"):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    set_run(run, size=size, bold=bold, color=color, name=font)
    return box


def rect(slide, left, top, width, height, fill):
    s = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    s.line.fill.background()
    return s


def rounded(slide, left, top, width, height, fill):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    s.line.fill.background()
    return s


def pill(slide, left, top, width, height, fill, text, *, text_color=WHITE, size=12):
    s = rounded(slide, left, top, width, height, fill)
    tf = s.text_frame
    tf.word_wrap = False
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = text
    set_run(run, size=size, bold=True, color=text_color)
    return s


def bg_foam(slide):
    rect(slide, 0, 0, W, H, FOAM)


def bg_ink(slide):
    rect(slide, 0, 0, W, H, INK)


def accent_bar(slide):
    rect(slide, Inches(0.7), Inches(0.5), Inches(1.1), Inches(0.08), TIDE)


def pic(slide, rel: str, left, top, width, height=None):
    path = SHOTS / rel
    if not path.exists():
        add_textbox(slide, left, top, width, Inches(0.4), f"Missing: {rel}", size=12, color=MUTED)
        return None
    if height is None:
        return slide.shapes.add_picture(str(path), left, top, width=width)
    return slide.shapes.add_picture(str(path), left, top, width=width, height=height)


def frame_label(slide, left, top, text):
    add_textbox(slide, left, top, Inches(6), Inches(0.3), text, size=11, bold=True, color=TIDE)


def card(slide, left, top, width, height, title, body, *, accent=TIDE):
    rounded(slide, left, top, width, height, WHITE)
    rect(slide, left, top, Inches(0.12), height, accent)
    add_textbox(slide, left + Inches(0.35), top + Inches(0.28), width - Inches(0.5), Inches(0.4), title, size=16, bold=True, color=INK)
    add_textbox(slide, left + Inches(0.35), top + Inches(0.7), width - Inches(0.5), height - Inches(0.9), body, size=13, color=MUTED)


def dual_shots(slide, eyebrow, title, left_rel, left_cap, right_rel, right_cap, *, dark=False):
    if dark:
        bg_ink(slide)
        eyebrow_c, title_c = TIDE_400, WHITE
    else:
        bg_foam(slide)
        accent_bar(slide)
        eyebrow_c, title_c = TIDE, INK
    add_textbox(slide, Inches(0.5), Inches(0.28), Inches(12), Inches(0.3), eyebrow, size=12, bold=True, color=eyebrow_c)
    add_textbox(slide, Inches(0.5), Inches(0.55), Inches(12), Inches(0.4), title, size=22, bold=True, color=title_c)
    frame_label(slide, Inches(0.45), Inches(1.1), left_cap)
    frame_label(slide, Inches(6.8), Inches(1.1), right_cap)
    pic(slide, left_rel, Inches(0.4), Inches(1.4), Inches(6.2))
    pic(slide, right_rel, Inches(6.75), Inches(1.4), Inches(6.2))


def full_shot(slide, eyebrow, title, rel, *, dark=True):
    if dark:
        bg_ink(slide)
        eyebrow_c, title_c = TIDE_400, WHITE
    else:
        bg_foam(slide)
        accent_bar(slide)
        eyebrow_c, title_c = TIDE, INK
    add_textbox(slide, Inches(0.55), Inches(0.28), Inches(12), Inches(0.28), eyebrow, size=12, bold=True, color=eyebrow_c)
    add_textbox(slide, Inches(0.55), Inches(0.55), Inches(12), Inches(0.4), title, size=22, bold=True, color=title_c)
    pic(slide, rel, Inches(0.55), Inches(1.15), Inches(12.2))


def build():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    prs = Presentation()
    prs.slide_width = W
    prs.slide_height = H
    blank = prs.slide_layouts[6]

    # 1 Title
    s = prs.slides.add_slide(blank)
    bg_ink(s)
    rect(s, 0, 0, Inches(0.28), H, TIDE)
    rect(s, Inches(0.28), 0, Inches(0.08), H, EMBER)
    pill(s, Inches(0.9), Inches(1.2), Inches(3.6), Inches(0.38), INK_800, "PORTFOLIO  ·  FULL STACK + RAG", size=11)
    add_textbox(s, Inches(0.9), Inches(1.85), Inches(8), Inches(1.0), "Anchova AI", size=52, bold=True, color=WHITE, font="Arial")
    add_textbox(s, Inches(0.9), Inches(2.95), Inches(9), Inches(0.5), "Ask your documents.", size=28, bold=True, color=TIDE_400)
    add_textbox(
        s,
        Inches(0.9),
        Inches(3.7),
        Inches(7.2),
        Inches(1.4),
        "Private document intelligence with grounded answers,\ndiligence playbooks, evidence packs, and campaigns\ncomposed from your PDFs — not open-web chat.",
        size=16,
        color=FOAM_100,
    )
    # mini preview collage on title
    pic(s, "landing/01-hero.png", Inches(8.4), Inches(1.5), Inches(4.4))
    add_textbox(s, Inches(0.9), Inches(6.5), Inches(11), Inches(0.35), "React · Express · PostgreSQL + pgvector · OpenRouter  ·  Screenshots from the live seeded demo", size=12, color=MUTED)

    # 2 Problem
    s = prs.slides.add_slide(blank)
    bg_foam(s)
    accent_bar(s)
    add_textbox(s, Inches(0.7), Inches(0.7), Inches(11), Inches(0.35), "THE PROBLEM", size=13, bold=True, color=TIDE)
    add_textbox(s, Inches(0.7), Inches(1.15), Inches(12), Inches(1.0), "Open AI chats win at trivia.\nWeak when you must be right about a contract.", size=30, bold=True, color=INK)
    for i, (t, b) in enumerate([
        ("Paste & pray", "Fluent answers can invent clauses that were never in the PDF."),
        ("No provenance", "Hard to show the page, chunk, or confidence behind a claim."),
        ("No workflow", "Chat is a dead end — diligence and outreach live elsewhere."),
    ]):
        card(s, Inches(0.7) + Inches(i * 4.05), Inches(3.6), Inches(3.85), Inches(2.5), t, b, accent=EMBER if i == 0 else TIDE)

    # 3 Solution + why image
    s = prs.slides.add_slide(blank)
    bg_foam(s)
    accent_bar(s)
    add_textbox(s, Inches(0.55), Inches(0.55), Inches(6), Inches(0.3), "THE PRODUCT", size=12, bold=True, color=TIDE)
    add_textbox(s, Inches(0.55), Inches(0.9), Inches(6), Inches(0.9), "Private RAG workspace.\nOwn · ground · ship proof.", size=26, bold=True, color=INK)
    for i, line in enumerate([
        "01  Own the corpus — upload, tag, pin, collect",
        "02  Ground every answer — pgvector + Strict mode",
        "03  Ship proof — playbooks, evidence, campaigns",
    ]):
        add_textbox(s, Inches(0.55), Inches(2.2 + i * 0.55), Inches(6), Inches(0.45), line, size=15, color=MUTED)
    pic(s, "landing/03-why-anchova.png", Inches(6.7), Inches(1.0), Inches(6.1))

    # 4 Product landing shot
    full_shot(s := prs.slides.add_slide(blank), "LANDING", "Brand + product surface.", "landing/02-product.png", dark=False)

    # 5 Hero full
    full_shot(prs.slides.add_slide(blank), "LANDING", "Hero — Ask your documents.", "landing/01-hero.png")

    # 6 Dashboard + library
    dual_shots(
        prs.slides.add_slide(blank),
        "WORKSPACE",
        "Dashboard intelligence · private library.",
        "app/01-dashboard.png",
        "Dashboard",
        "app/02-library.png",
        "Library — Acme MSA + Contoso handbook",
    )

    # 7 Document + chat
    dual_shots(
        prs.slides.add_slide(blank),
        "GROUNDED CORE",
        "Document insights · Strict chat with citations.",
        "app/03-document.png",
        "Document detail — summary & structured insights",
        "app/04-chat.png",
        "Grounded chat",
    )

    # 8 Compare + playbooks
    dual_shots(
        prs.slides.add_slide(blank),
        "DILIGENCE",
        "Compare two MSAs · role playbooks.",
        "app/05-compare.png",
        "Compare — MSA v1 vs v2",
        "app/06-playbooks.png",
        "Playbooks — Legal / HR / Finance / Security",
    )

    # 9 Intelligence + billing
    dual_shots(
        prs.slides.add_slide(blank),
        "INTELLIGENCE + HONESTY",
        "Corpus rollup · Basic / Premium credit wallet.",
        "app/07-intelligence.png",
        "Intelligence hub",
        "app/10-billing.png",
        "Billing — metered OpenRouter credits",
    )

    # 10 Campaigns
    dual_shots(
        prs.slides.add_slide(blank),
        "DIFFERENTIATOR",
        "Grounded campaigns — marketing that cites the PDF.",
        "app/08-campaigns.png",
        "Campaigns list",
        "app/09-campaign-editor.png",
        "Editor — compose with RAG",
        dark=False,
    )

    # 11 Pipeline
    s = prs.slides.add_slide(blank)
    bg_foam(s)
    accent_bar(s)
    add_textbox(s, Inches(0.7), Inches(0.7), Inches(11), Inches(0.3), "RAG PIPELINE", size=13, bold=True, color=TIDE)
    add_textbox(s, Inches(0.7), Inches(1.1), Inches(12), Inches(0.55), "Upload → embed → retrieve → ground → deliver.", size=26, bold=True, color=INK)
    steps = [
        ("01 Ingest", "Extract · chunk\nembed · insights"),
        ("02 Store", "PostgreSQL\n+ pgvector"),
        ("03 Retrieve", "Similarity\n+ distance gate"),
        ("04 Answer", "LLM + citations\nconfidence"),
        ("05 Ship", "Playbooks\ncampaigns · packs"),
    ]
    for i, (t, b) in enumerate(steps):
        x = Inches(0.55) + Inches(i * 2.55)
        rounded(s, x, Inches(2.4), Inches(2.35), Inches(3.5), INK if i % 2 else WHITE)
        tc, bc = (WHITE, FOAM_100) if i % 2 else (INK, MUTED)
        add_textbox(s, x + Inches(0.2), Inches(2.75), Inches(2), Inches(0.7), t, size=16, bold=True, color=TIDE if not i % 2 else TIDE_400)
        add_textbox(s, x + Inches(0.2), Inches(3.7), Inches(2), Inches(1.5), b, size=14, color=bc)

    # 12 Stack
    s = prs.slides.add_slide(blank)
    bg_foam(s)
    accent_bar(s)
    add_textbox(s, Inches(0.7), Inches(0.7), Inches(11), Inches(0.3), "STACK", size=13, bold=True, color=TIDE)
    add_textbox(s, Inches(0.7), Inches(1.1), Inches(12), Inches(0.5), "Production-shaped. Portfolio-honest.", size=26, bold=True, color=INK)
    stack = [
        ("Frontend", "React 18 · Vite · TypeScript · Tailwind · Lucide"),
        ("Backend", "Express · Zod · JWT · Multer · Swagger · logger"),
        ("Data", "Local PostgreSQL · pgvector · sqlScripts/ 00007–00010"),
        ("AI", "OpenRouter only · credit metering · Strict grounding"),
        ("Patterns", "routes → controller → service → schema"),
        ("Demo ops", "seed:demo-data · db:backup · portfolio stills + video"),
    ]
    for i, (t, b) in enumerate(stack):
        r, c = divmod(i, 2)
        x = Inches(0.7) + Inches(c * 6.2)
        y = Inches(2.0) + Inches(r * 1.5)
        rounded(s, x, y, Inches(5.95), Inches(1.3), WHITE)
        add_textbox(s, x + Inches(0.3), y + Inches(0.25), Inches(5.3), Inches(0.35), t, size=15, bold=True, color=TIDE)
        add_textbox(s, x + Inches(0.3), y + Inches(0.65), Inches(5.3), Inches(0.45), b, size=13, color=MUTED)

    # 13 Demo path
    s = prs.slides.add_slide(blank)
    bg_foam(s)
    accent_bar(s)
    add_textbox(s, Inches(0.7), Inches(0.7), Inches(11), Inches(0.3), "LINKEDIN / INTERVIEW PATH", size=13, bold=True, color=TIDE)
    add_textbox(s, Inches(0.7), Inches(1.1), Inches(12), Inches(0.5), "Six beats. Real seeded data.", size=26, bold=True, color=INK)
    beats = [
        ("1", "Login", "demo@anchova.local"),
        ("2", "Library", "Acme + Contoso"),
        ("3", "Chat", "Refund window"),
        ("4", "Compare", "MSA v1 vs v2"),
        ("5", "Campaign", "Compose from PDF"),
        ("6", "Billing", "Show the wallet"),
    ]
    for i, (n, t, b) in enumerate(beats):
        x = Inches(0.55) + Inches(i * 2.15)
        rounded(s, x, Inches(2.5), Inches(2.0), Inches(3.3), INK if i % 2 else WHITE)
        tc = WHITE if i % 2 else INK
        bc = FOAM_100 if i % 2 else MUTED
        add_textbox(s, x + Inches(0.1), Inches(2.85), Inches(1.8), Inches(0.4), n, size=22, bold=True, color=TIDE_400 if i % 2 else TIDE, align=PP_ALIGN.CENTER)
        add_textbox(s, x + Inches(0.1), Inches(3.5), Inches(1.8), Inches(0.4), t, size=15, bold=True, color=tc, align=PP_ALIGN.CENTER)
        add_textbox(s, x + Inches(0.1), Inches(4.2), Inches(1.8), Inches(0.9), b, size=12, color=bc, align=PP_ALIGN.CENTER)
    add_textbox(s, Inches(0.7), Inches(6.4), Inches(12), Inches(0.4), "Also: portfolio/video walkthrough (~8 min) + captions/LINKEDIN.md", size=13, color=MUTED)

    # 14 Close
    s = prs.slides.add_slide(blank)
    bg_ink(s)
    rect(s, 0, 0, Inches(0.28), H, TIDE)
    rect(s, Inches(0.28), 0, Inches(0.08), H, EMBER)
    add_textbox(s, Inches(0.9), Inches(1.9), Inches(11), Inches(0.4), "Thanks for watching.", size=16, bold=True, color=TIDE_400)
    add_textbox(s, Inches(0.9), Inches(2.45), Inches(11), Inches(0.9), "Anchova AI", size=48, bold=True, color=WHITE)
    add_textbox(s, Inches(0.9), Inches(3.5), Inches(11), Inches(0.5), "Ask your documents.", size=26, bold=True, color=FOAM)
    add_textbox(
        s,
        Inches(0.9),
        Inches(4.4),
        Inches(11),
        Inches(1.1),
        "Private RAG · diligence · grounded campaigns · metered credits\nGitHub: AmeenPashaA/anchova-ai",
        size=15,
        color=MUTED,
    )
    pill(s, Inches(0.9), Inches(6.1), Inches(3.0), Inches(0.42), TIDE, "BUILD IN PUBLIC", size=12)
    pic(s, "app/01-dashboard.png", Inches(8.3), Inches(4.6), Inches(4.5))

    prs.save(str(OUT))
    print(f"Wrote {OUT}")
    print(f"Slides: {len(prs.slides)}")
    # verify images exist count
    used = list(SHOTS.rglob("*.png"))
    print(f"Screenshot pool: {len(used)} PNGs available")


if __name__ == "__main__":
    build()
