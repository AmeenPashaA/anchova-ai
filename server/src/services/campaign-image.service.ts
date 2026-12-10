import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env, uploadAbsolutePath } from "../config/env.js";
import { logger } from "../utils/logger.js";

function brandDir() {
  const dir = path.join(uploadAbsolutePath, "campaigns");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function svgPlaceholder(prompt: string, primary = "#0F766E", accent = "#EA580C") {
  const safe = prompt
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .slice(0, 120);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${primary}"/>
      <stop offset="100%" stop-color="${accent}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="675" fill="#F8FAFC"/>
  <rect x="40" y="40" width="1120" height="595" rx="28" fill="url(#g)" opacity="0.18"/>
  <rect x="80" y="120" width="480" height="14" rx="7" fill="${primary}" opacity="0.55"/>
  <rect x="80" y="160" width="360" height="14" rx="7" fill="${accent}" opacity="0.45"/>
  <text x="80" y="280" font-family="Georgia, serif" font-size="42" fill="#0F172A">${safe}</text>
  <text x="80" y="560" font-family="system-ui,sans-serif" font-size="22" fill="#334155">DocuMind Campaign Visual</text>
</svg>`;
}

async function tryOpenRouterImage(prompt: string): Promise<Buffer | null> {
  const model = env.OPENROUTER_IMAGE_MODEL;
  if (!model) return null;

  try {
    const res = await fetch(`${env.OPENROUTER_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": env.CLIENT_URL,
        "X-Title": "DocuMind AI Campaigns",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: `Generate a marketing image for this brief (return image if the model supports it): ${prompt}`,
          },
        ],
        modalities: ["image", "text"],
      }),
    });

    if (!res.ok) {
      logger.warn(`OpenRouter image model HTTP ${res.status}`);
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: {
          images?: Array<{ image_url?: { url?: string } }>;
          content?: unknown;
        };
      }>;
    };

    const url = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    if (!url) return null;

    if (url.startsWith("data:image")) {
      const base64 = url.split(",")[1];
      if (!base64) return null;
      return Buffer.from(base64, "base64");
    }

    const imgRes = await fetch(url);
    if (!imgRes.ok) return null;
    return Buffer.from(await imgRes.arrayBuffer());
  } catch (err) {
    logger.warn("OpenRouter image generation failed; using placeholder", err);
    return null;
  }
}

/** Generate a campaign section image; falls back to SVG placeholder. Returns public /uploads URL. */
export async function generateCampaignImage(input: {
  prompt: string;
  primaryColor?: string;
  accentColor?: string;
}): Promise<{ url: string; placeholder: boolean }> {
  const dir = brandDir();
  const id = randomUUID().slice(0, 12);

  const buffer = await tryOpenRouterImage(input.prompt);
  if (buffer) {
    const file = `campaign-${id}.png`;
    fs.writeFileSync(path.join(dir, file), buffer);
    return { url: `/uploads/campaigns/${file}`, placeholder: false };
  }

  const file = `campaign-${id}.svg`;
  fs.writeFileSync(
    path.join(dir, file),
    svgPlaceholder(input.prompt, input.primaryColor, input.accentColor),
    "utf8",
  );
  return { url: `/uploads/campaigns/${file}`, placeholder: true };
}
