#!/usr/bin/env node
/**
 * Anchova portfolio walkthrough — explain first, then drive each module.
 * Male voice: Edge TTS en-US-ChristopherNeural
 *
 *   npm run portfolio:video              # 1920×1080 → anchova-walkthrough.mp4
 *   npm run portfolio:video:1440         # 1440×900  → anchova-walkthrough-1440x900.mp4
 *
 * Env: VIEWPORT_W VIEWPORT_H OUT_NAME WORK_DIR DEMO_VOICE PORTFOLIO_URL
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { PuppeteerScreenRecorder } from "puppeteer-screen-recorder";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TOOLS = path.join(ROOT, ".tools");
const FFMPEG = path.join(TOOLS, "ffmpeg", "ffmpeg");
const FFPROBE = path.join(TOOLS, "ffmpeg", "ffprobe");
const EDGE_TTS = path.join(TOOLS, "tts-venv", "bin", "edge-tts");
const VOICE = process.env.DEMO_VOICE || "en-US-ChristopherNeural";
const BASE = process.env.PORTFOLIO_URL || "http://127.0.0.1:5173";
const DEMO = { email: "demo@anchova.local", password: "DemoPass123!" };
const CHROME =
  process.env.CHROME_PATH ||
  ["/usr/bin/google-chrome", "/usr/bin/chromium-browser"].find((p) => fs.existsSync(p));

const VW = Number(process.env.VIEWPORT_W || 1920);
const VH = Number(process.env.VIEWPORT_H || 1080);
const OUT_DIR = path.join(ROOT, "portfolio", "video");
const WORK = path.join(OUT_DIR, process.env.WORK_DIR || "_work");
const FINAL = path.join(OUT_DIR, process.env.OUT_NAME || "anchova-walkthrough.mp4");

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { encoding: "utf8", ...opts });
  if (res.status !== 0) {
    throw new Error(`${cmd} ${args.join(" ")}\n${res.stderr || res.stdout}`);
  }
  return res;
}

function audioDuration(file) {
  const res = run(FFPROBE, [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    file,
  ]);
  return Math.max(0.5, parseFloat(String(res.stdout).trim()));
}

async function synthesize(text, outMp3) {
  // --rate=-5% must be one argv (leading minus breaks argparse otherwise)
  run(EDGE_TTS, ["--voice", VOICE, "--rate=-5%", "--text", text, "--write-media", outMp3]);
  return audioDuration(outMp3);
}

async function humanMove(page, x, y) {
  await page.mouse.move(x, y, { steps: 16 });
}

async function softScroll(page, dy) {
  await page.evaluate(async (delta) => {
    let left = Math.abs(delta);
    const dir = Math.sign(delta);
    while (left > 0) {
      window.scrollBy(0, dir * Math.min(36, left));
      left -= 36;
      await new Promise((r) => setTimeout(r, 18));
    }
  }, dy);
}

async function goto(page, route) {
  await page.goto(`${BASE}${route}`, { waitUntil: "networkidle2", timeout: 45000 });
  await sleep(550);
}

async function login(page) {
  await goto(page, "/login");
  await page.waitForSelector('input[type="email"]', { timeout: 15000 });
  await humanMove(page, 960, 500);
  await page.click('input[type="email"]', { clickCount: 3 });
  await page.type('input[type="email"]', DEMO.email, { delay: 40 });
  await page.click('input[type="password"]', { clickCount: 3 });
  await page.type('input[type="password"]', DEMO.password, { delay: 40 });
  await sleep(500);
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 30000 }).catch(() => null),
    page.click('button[type="submit"]'),
  ]);
  await sleep(900);
  if (!page.url().includes("/app")) await goto(page, "/app");
}

async function hold(page, seconds, { scroll = 0 } = {}) {
  const end = Date.now() + seconds * 1000;
  if (scroll) await softScroll(page, scroll);
  while (Date.now() < end) {
    const remaining = end - Date.now();
    if (remaining < 180) break;
    await humanMove(page, 680 + Math.random() * 520, 340 + Math.random() * 300);
    await sleep(Math.min(1000, remaining));
  }
}

/**
 * PART A — Explain (landing, no login yet)
 * PART B — Walk through seeded workspace
 * Target under 10 minutes.
 */
const SECTIONS = [
  // ─── EXPLAIN ─────────────────────────────────────────────
  {
    id: "01-explain-hook",
    text: `Welcome. Before I click through the product, I will explain what Anchova AI is, who it is for, and why I built it this way.

Most teams reach for open AI chats or other open agents when a document question appears. Those tools are strong at open-world brainstorming. They are weaker when you are paid to be correct about a specific contract, handbook, or policy — and you need provenance you can defend.`,
    async play(page) {
      await goto(page, "/");
      await page.evaluate(() => window.scrollTo(0, 0));
      await hold(page, 5);
    },
  },
  {
    id: "02-explain-problem",
    text: `The failure mode is familiar. You paste a PDF into a general chatbot. The answer sounds fluent. Later you discover a clause was invented, a date was rounded, or a refund window came from training data — not from your file.

Anchova is built for the opposite job: private document intelligence. Your PDFs stay yours. Answers must be grounded in retrieved chunks. If the evidence is weak, the system should refuse instead of guessing. That refusal is part of the product promise.`,
    async play(page) {
      await softScroll(page, 280);
      await hold(page, 4);
    },
  },
  {
    id: "03-explain-what",
    text: `In one sentence: Anchova is a full-stack R A G workspace — retrieval augmented generation — for private PDFs.

You upload contracts and policies. The system extracts text, chunks it, embeds it, and stores vectors in local PostgreSQL with pgvector. Then you ask questions and get citations and confidence.

It does not stop at chat. The same grounded corpus powers diligence playbooks, evidence packs, document compare, an intelligence hub, collections, activity history, a credit wallet, and grounded marketing campaigns that compose outreach from the PDF itself.`,
    async play(page) {
      await page.evaluate(() =>
        document.getElementById("strategy")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
      await sleep(900);
      await softScroll(page, 220);
    },
  },
  {
    id: "04-explain-pipeline",
    text: `Here is the pipeline in order.

Upload a PDF. Extract text. Split into chunks. Embed through OpenRouter. Store vectors in PostgreSQL with pgvector — local by default, no Docker or Neon unless you ask later.

When you ask a question, we embed the question, run similarity search, apply a grounding distance gate, then call the language model with retrieved context only. Citations and confidence come back with the answer. That loop is the core: ask your documents, with proof.`,
    async play(page) {
      await page.evaluate(() =>
        document.getElementById("showcase")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
      await sleep(900);
      await softScroll(page, 260);
    },
  },
  {
    id: "05-explain-positioning",
    text: `Positioning against open AI chats and other open agents is intentional.

They win on open-world trivia and creative chat. Anchova wins on private proof: own the corpus, ground every answer, then ship that proof into diligence and outreach.

Credits keep the demo honest. Basic starts with three AI credits. Premium includes fifteen. Ingest, chat, playbooks, compose, and semantic search consume credits. Ordinary CRUD stays free. That is how a portfolio demo can still feel like a real product.`,
    async play(page) {
      await page.evaluate(() =>
        document.getElementById("why")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
      await sleep(800);
      await softScroll(page, 200);
      await page.evaluate(() =>
        document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
      await sleep(700);
    },
  },
  {
    id: "06-explain-to-walk",
    text: `That finishes the explanation. Next is a live walkthrough with seeded data — Avery Cole's demo account — Acme Cloud master service agreements version one and two, plus a Contoso employee handbook — so every module shows real work, not empty placeholders.`,
    async play(page) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
      await sleep(1000);
    },
  },

  // ─── WALKTHROUGH ─────────────────────────────────────────
  {
    id: "07-login",
    text: `Signing in as the demo user — demo at anchova dot local. After login we enter the authenticated shell: home, library, search, playbooks, compare, campaigns, and a More menu for the rest of the workspace.`,
    async play(page) {
      await login(page);
    },
  },
  {
    id: "08-dashboard",
    text: `Dashboard first. Avery sees corpus readiness — three documents, all ready — seven-day activity, and grounding quality meters such as grounded rate and average confidence.

Quick actions jump to library, search, playbooks, or campaigns. This is an operations home screen, not a blank chat box.`,
    async play(page) {
      await goto(page, "/app");
      await hold(page, 4, { scroll: 200 });
      await softScroll(page, 320);
    },
  },
  {
    id: "09-library",
    text: `Library is the private corpus. Acme Cloud MSA version one and version two are pinned for contract-change reviews. The Contoso handbook is favorited for HR and workplace policy questions.

Each row shows ready status, tags, favorites, and pins — ownership of the documents starts here.`,
    async play(page) {
      await goto(page, "/app/library");
      await hold(page, 5, { scroll: 200 });
    },
  },
  {
    id: "10-document",
    text: `Opening Acme Cloud MSA version two. After ingest you get a summary, suggested questions, and structured insights — parties, deadlines, obligations, and risks.

That is the payoff of the pipeline: not only searchable text, but a brief of what matters in the PDF before you even ask a question.`,
    async play(page) {
      await goto(page, "/app/library");
      const href = await page.evaluate(() => {
        const links = [...document.querySelectorAll('a[href*="/app/documents/"]')];
        const prefer = links.find((a) => /v2|MSA/i.test(a.textContent || ""));
        return (prefer || links[0])?.getAttribute("href") || null;
      });
      if (href) {
        await page.goto(`${BASE}${href}`, { waitUntil: "networkidle2", timeout: 45000 });
        await sleep(800);
        await softScroll(page, 420);
      } else {
        await softScroll(page, 240);
      }
    },
  },
  {
    id: "11-chat",
    text: `Grounded chat is the core loop. Select a ready PDF and ask something precise — refund window, termination notice, breach notification. Anchova retrieves similar chunks, gates weak hits, then answers with citations and confidence.

If the document does not support the claim, Strict mode should refuse. That is how you stay honest with stakeholders.`,
    async play(page) {
      await goto(page, "/app/chat");
      await hold(page, 4);
      await page.evaluate(() => {
        const el = [...document.querySelectorAll("button, a, [role='option']")].find((n) =>
          /Acme|MSA|Handbook|Contoso/i.test(n.textContent || ""),
        );
        el?.click();
      });
      await sleep(1200);
      await softScroll(page, 160);
    },
  },
  {
    id: "12-search",
    text: `Search spans the library with keyword and semantic modes. When you remember a phrase like refund window but not which file, this is faster than opening every PDF by hand. You can also scope search to a collection when the corpus grows.`,
    async play(page) {
      await goto(page, "/app/search");
      const input = await page.$(
        'input[type="search"], input[placeholder*="Search" i], input[name="q"], input[type="text"]',
      );
      if (input) {
        await input.click({ clickCount: 3 });
        await input.type("refund window", { delay: 45 });
        await sleep(500);
        await page.keyboard.press("Enter").catch(() => null);
      }
      await sleep(1600);
      await softScroll(page, 120);
    },
  },
  {
    id: "13-compare",
    text: `Compare runs one question across two documents. For Avery that means MSA version one versus version two — where they agree, where they differ, and labeled evidence for diligence. That is the contract-change story in one screen.`,
    async play(page) {
      await goto(page, "/app/compare");
      await hold(page, 5, { scroll: 200 });
    },
  },
  {
    id: "14-intel-playbooks",
    text: `Intelligence rolls up parties, deadlines, obligations, and risks across the corpus — a briefing view for the whole library.

Playbooks run role questionnaires — legal, HR, finance, security — through the same R A G path, so diligence is repeatable instead of one-off chat threads.`,
    async play(page) {
      await goto(page, "/app/intelligence");
      await hold(page, 3.5, { scroll: 160 });
      await goto(page, "/app/playbooks");
      await hold(page, 4, { scroll: 180 });
    },
  },
  {
    id: "15-evidence-collections",
    text: `Evidence packs export insights and answers into downloadable audit JSON when someone asks you to show your work.

Collections group related documents — vendor MSAs in one place, workplace policies in another — so search and workflows stay scoped as the library grows.`,
    async play(page) {
      await goto(page, "/app/evidence");
      await hold(page, 3.5, { scroll: 140 });
      await goto(page, "/app/collections");
      await hold(page, 3.5, { scroll: 160 });
    },
  },
  {
    id: "16-campaigns",
    text: `Grounded campaigns are the marketing layer. The same private PDF that powered chat can power outreach: brand kit, recipients, multi-section layouts, then compose with R A G so claims stay tied to the source document.`,
    async play(page) {
      await goto(page, "/app/campaigns");
      await hold(page, 5, { scroll: 240 });
    },
  },
  {
    id: "17-campaign-editor",
    text: `Opening a ready campaign — Acme MSA version two, refund and S L A update. You set title, subject, grounding document, prompt, and layout — mixed, stacked, or image left or right.

Compose with R A G fills the sections from the PDF. Preview and send always write a campaign send log. Live delivery uses Resend or S M T P when configured; otherwise the demo still records the attempt safely.`,
    async play(page) {
      await goto(page, "/app/campaigns");
      const href = await page.evaluate(() => {
        const a = [...document.querySelectorAll("a")].find((el) =>
          /\/app\/campaigns\/[^/]+/.test(el.getAttribute("href") || ""),
        );
        return a?.getAttribute("href") || null;
      });
      if (href) {
        await page.goto(`${BASE}${href}`, { waitUntil: "networkidle2", timeout: 45000 });
        await sleep(900);
        await softScroll(page, 400);
      }
    },
  },
  {
    id: "18-billing-close",
    text: `Billing shows the credit wallet — Premium in this demo — so AI usage stays visible and honest.

Activity is the audit trail. Profile holds workspace identity.

That completes the detailed walkthrough. Anchova AI: private R A G on PostgreSQL and pgvector, grounded answers, diligence tools, and document-backed campaigns — a full-stack portfolio product, not a thin chat wrapper.

Thanks for watching.`,
    async play(page) {
      await goto(page, "/app/billing");
      await hold(page, 3.5, { scroll: 160 });
      await goto(page, "/app/activity");
      await hold(page, 2.5, { scroll: 120 });
      await goto(page, "/app/profile");
      await sleep(900);
      await goto(page, "/");
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
      await sleep(1200);
    },
  },
];

async function main() {
  fs.mkdirSync(WORK, { recursive: true });
  for (const f of fs.readdirSync(WORK)) {
    fs.unlinkSync(path.join(WORK, f));
  }
  if (!CHROME) throw new Error("Chrome not found");
  if (!fs.existsSync(FFMPEG) || !fs.existsSync(EDGE_TTS)) {
    throw new Error("Missing .tools/ffmpeg or edge-tts — see portfolio/video/README.md");
  }

  console.log(`→ Explain + walkthrough · ${VW}×${VH} · voice ${VOICE}`);
  console.log(`→ Output ${FINAL}`);
  const audioFiles = [];
  for (const section of SECTIONS) {
    const mp3 = path.join(WORK, `${section.id}.mp3`);
    process.stdout.write(`  audio ${section.id}… `);
    const dur = await synthesize(section.text, mp3);
    section.duration = dur;
    audioFiles.push(mp3);
    console.log(`${dur.toFixed(1)}s`);
  }

  const listFile = path.join(WORK, "audio-list.txt");
  fs.writeFileSync(
    listFile,
    audioFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"),
  );
  const narration = path.join(WORK, "narration.mp3");
  run(FFMPEG, ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", narration]);
  const totalAudio = audioDuration(narration);
  console.log(`→ Narration ${totalAudio.toFixed(1)}s (~${(totalAudio / 60).toFixed(1)} min)`);
  if (totalAudio > 600) {
    console.warn("⚠ Over 10 minutes of narration — trim SECTIONS text.");
  }

  console.log(`→ Recording ${VW}×${VH}`);
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    defaultViewport: { width: VW, height: VH },
    args: ["--no-sandbox", "--disable-setuid-sandbox", `--window-size=${VW},${VH}`],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1 });

  const rawVideo = path.join(WORK, "capture.mp4");
  const recorder = new PuppeteerScreenRecorder(page, {
    followNewTab: false,
    fps: 24,
    ffmpeg_Path: FFMPEG,
    videoFrame: { width: VW, height: VH },
    aspectRatio: "16:9",
    videoCrf: 20,
    videoCodec: "libx264",
    videoPreset: "veryfast",
    videoBitrate: VW >= 1920 ? 2800 : 2200,
  });

  await recorder.start(rawVideo);
  try {
    for (const section of SECTIONS) {
      console.log(`  scene ${section.id}`);
      const t0 = Date.now();
      await section.play(page);
      const spent = (Date.now() - t0) / 1000;
      const need = section.duration + 0.5 - spent;
      if (need > 0) await hold(page, need);
    }
  } finally {
    await recorder.stop();
    await browser.close();
  }

  console.log("→ Muxing video + narration");
  run(FFMPEG, [
    "-y",
    "-i",
    rawVideo,
    "-i",
    narration,
    "-filter_complex",
    "[0:v]fps=24,format=yuv420p,setsar=1[v]",
    "-map",
    "[v]",
    "-map",
    "1:a",
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "20",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    "-movflags",
    "+faststart",
    FINAL,
  ]);

  const finalDur = audioDuration(FINAL);
  const sizeMb = (fs.statSync(FINAL).size / (1024 * 1024)).toFixed(1);
  console.log(`\nDone: ${FINAL}`);
  console.log(`~${(finalDur / 60).toFixed(1)} min · ${sizeMb} MB · ${VOICE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
