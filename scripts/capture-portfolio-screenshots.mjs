#!/usr/bin/env node
/**
 * Curated LinkedIn / portfolio stills — 12 frames at 1440×900.
 *   npm run portfolio:shots
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "portfolio", "screenshots");
const BASE = process.env.PORTFOLIO_URL || "http://127.0.0.1:5173";
const DEMO = { email: "demo@documind.local", password: "DemoPass123!" };
const W = 1440;
const H = 900;
const CHROME =
  process.env.CHROME_PATH ||
  ["/usr/bin/google-chrome", "/usr/bin/chromium-browser"].find((p) => fs.existsSync(p));

async function shot(page, rel) {
  const dest = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await page.screenshot({ path: dest, type: "png" });
  console.log("✓", rel);
}

async function goto(page, route) {
  await page.goto(`${BASE}${route}`, { waitUntil: "networkidle2", timeout: 30000 });
  await new Promise((r) => setTimeout(r, 700));
}

async function login(page) {
  await goto(page, "/login");
  await page.waitForSelector('input[type="email"]', { timeout: 15000 });
  await page.click('input[type="email"]', { clickCount: 3 });
  await page.type('input[type="email"]', DEMO.email, { delay: 18 });
  await page.click('input[type="password"]', { clickCount: 3 });
  await page.type('input[type="password"]', DEMO.password, { delay: 18 });
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 30000 }).catch(() => null),
    page.click('button[type="submit"]'),
  ]);
  await new Promise((r) => setTimeout(r, 600));
  if (!page.url().includes("/app")) await goto(page, "/app");
}

async function main() {
  if (!CHROME) throw new Error("Chrome not found");
  for (const dir of ["landing", "app"]) {
    const folder = path.join(OUT, dir);
    fs.mkdirSync(folder, { recursive: true });
    for (const f of fs.readdirSync(folder)) {
      if (f.endsWith(".png")) fs.unlinkSync(path.join(folder, f));
    }
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
    args: [`--window-size=${W},${H}`, "--no-sandbox", "--disable-setuid-sandbox"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });

  try {
    // —— Landing (3) ——
    await goto(page, "/");
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise((r) => setTimeout(r, 400));
    await shot(page, "landing/01-hero.png");

    await page.evaluate(() =>
      document.getElementById("showcase")?.scrollIntoView({ block: "start" }),
    );
    await new Promise((r) => setTimeout(r, 500));
    await shot(page, "landing/02-product.png");

    await page.evaluate(() =>
      document.getElementById("why")?.scrollIntoView({ block: "start" }),
    );
    await new Promise((r) => setTimeout(r, 500));
    await shot(page, "landing/03-why-documind.png");

    // —— App (9) ——
    await login(page);

    await goto(page, "/app");
    await shot(page, "app/01-dashboard.png");

    await goto(page, "/app/library");
    await shot(page, "app/02-library.png");

    // Document detail — links are /app/documents/:id
    const docHref = await page.evaluate(() => {
      const links = [...document.querySelectorAll('a[href*="/app/documents/"]')];
      const prefer = links.find((a) => /v2|MSA/i.test(a.textContent || ""));
      return (prefer || links[0])?.getAttribute("href") || null;
    });
    if (docHref) {
      await goto(page, docHref);
      await shot(page, "app/03-document.png");
    } else {
      console.warn("⚠ document detail skipped");
    }

    await goto(page, "/app/chat");
    await page.evaluate(() => {
      const el = [...document.querySelectorAll("button, a, [role='option']")].find((n) =>
        /Acme|MSA|Handbook|Contoso/i.test(n.textContent || ""),
      );
      el?.click();
    });
    await new Promise((r) => setTimeout(r, 900));
    await shot(page, "app/04-chat.png");

    await goto(page, "/app/compare");
    await shot(page, "app/05-compare.png");

    await goto(page, "/app/playbooks");
    await shot(page, "app/06-playbooks.png");

    await goto(page, "/app/intelligence");
    await shot(page, "app/07-intelligence.png");

    await goto(page, "/app/campaigns");
    await shot(page, "app/08-campaigns.png");

    const campHref = await page.evaluate(() => {
      const a = [...document.querySelectorAll("a")].find((el) =>
        /\/app\/campaigns\/[^/]+/.test(el.getAttribute("href") || ""),
      );
      return a?.getAttribute("href") || null;
    });
    if (campHref) {
      await goto(page, campHref);
      await shot(page, "app/09-campaign-editor.png");
    } else {
      console.warn("⚠ campaign editor skipped");
    }

    await goto(page, "/app/billing");
    await shot(page, "app/10-billing.png");
  } finally {
    await browser.close();
  }

  // Count (landing 3 + app up to 10 = 12 when all succeed)
  const n = [...fs.readdirSync(path.join(OUT, "landing")), ...fs.readdirSync(path.join(OUT, "app"))].filter(
    (f) => f.endsWith(".png"),
  ).length;
  console.log(`\nDone → ${OUT} · ${n} stills @ ${W}×${H}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
