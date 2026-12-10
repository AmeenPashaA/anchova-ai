import type { CampaignSection } from "../../services/campaign-compose.service.js";

type Brand = {
  brandName: string;
  tagline?: string | null;
  logoUrl?: string | null;
  primaryColor: string;
  accentColor: string;
  footerHtml?: string | null;
};

function absUrl(base: string, url?: string | null) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${base.replace(/\/$/, "")}${url.startsWith("/") ? url : `/${url}`}`;
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sectionHtml(section: CampaignSection, brand: Brand, assetBase: string): string {
  const img = absUrl(assetBase, section.imageUrl);
  const citations =
    section.citationExcerpts && section.citationExcerpts.length
      ? `<p style="margin:12px 0 0;font-size:12px;color:#64748b;border-left:3px solid ${brand.accentColor};padding-left:10px;">${section.citationExcerpts
          .map((c) => `“${escapeHtml(c)}”`)
          .join("<br/>")}</p>`
      : "";

  if (section.type === "splitLeft" && img) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
      <tr>
        <td width="46%" style="vertical-align:middle;padding-right:16px;">
          <img src="${escapeHtml(img)}" alt="" width="280" style="display:block;width:100%;max-width:280px;border-radius:12px;"/>
        </td>
        <td width="54%" style="vertical-align:middle;">
          <h2 style="margin:0 0 8px;font-size:22px;color:#0f172a;">${escapeHtml(section.headline)}</h2>
          <p style="margin:0;font-size:15px;line-height:1.55;color:#334155;">${escapeHtml(section.body)}</p>
          ${citations}
        </td>
      </tr>
    </table>`;
  }

  if (section.type === "splitRight" && img) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
      <tr>
        <td width="54%" style="vertical-align:middle;padding-right:16px;">
          <h2 style="margin:0 0 8px;font-size:22px;color:#0f172a;">${escapeHtml(section.headline)}</h2>
          <p style="margin:0;font-size:15px;line-height:1.55;color:#334155;">${escapeHtml(section.body)}</p>
          ${citations}
        </td>
        <td width="46%" style="vertical-align:middle;">
          <img src="${escapeHtml(img)}" alt="" width="280" style="display:block;width:100%;max-width:280px;border-radius:12px;"/>
        </td>
      </tr>
    </table>`;
  }

  if (section.type === "hero") {
    return `<div style="margin:8px 0 28px;padding:28px;border-radius:16px;background:${brand.primaryColor};color:#fff;">
      <h1 style="margin:0 0 10px;font-size:28px;line-height:1.2;">${escapeHtml(section.headline)}</h1>
      <p style="margin:0;font-size:16px;line-height:1.55;opacity:0.95;">${escapeHtml(section.body)}</p>
      ${img ? `<img src="${escapeHtml(img)}" alt="" style="display:block;margin-top:18px;width:100%;max-width:520px;border-radius:12px;"/>` : ""}
    </div>${citations}`;
  }

  if (section.type === "cta") {
    return `<div style="margin:28px 0;padding:20px;border-radius:14px;border:1px solid ${brand.accentColor}55;background:#fff;">
      <h2 style="margin:0 0 8px;font-size:20px;color:#0f172a;">${escapeHtml(section.headline)}</h2>
      <p style="margin:0 0 14px;font-size:15px;color:#334155;">${escapeHtml(section.body)}</p>
      <a href="${escapeHtml(assetBase)}" style="display:inline-block;padding:10px 16px;border-radius:10px;background:${brand.accentColor};color:#fff;text-decoration:none;font-weight:600;">Open DocuMind</a>
    </div>`;
  }

  return `<div style="margin:20px 0;">
    <h2 style="margin:0 0 8px;font-size:20px;color:#0f172a;">${escapeHtml(section.headline)}</h2>
    <p style="margin:0;font-size:15px;line-height:1.55;color:#334155;">${escapeHtml(section.body)}</p>
    ${img ? `<img src="${escapeHtml(img)}" alt="" style="display:block;margin-top:14px;width:100%;max-width:560px;border-radius:12px;"/>` : ""}
    ${citations}
  </div>`;
}

export function renderCampaignHtml(input: {
  subject: string;
  sections: CampaignSection[];
  brand: Brand;
  assetBase: string;
}): string {
  const logo = absUrl(input.assetBase, input.brand.logoUrl);
  const sections = input.sections.map((s) => sectionHtml(s, input.brand, input.assetBase)).join("\n");
  const footer =
    input.brand.footerHtml ||
    `<p style="margin:0;">${escapeHtml(input.brand.brandName)} · Grounded campaign from DocuMind AI</p>`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>${escapeHtml(input.subject)}</title>
</head>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:18px;padding:28px 32px;border:1px solid #e2e8f0;">
        <tr><td>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px;">
            ${logo ? `<img src="${escapeHtml(logo)}" alt="" height="36" style="height:36px;width:auto;"/>` : ""}
            <div>
              <div style="font-size:18px;font-weight:700;color:#0f172a;">${escapeHtml(input.brand.brandName)}</div>
              ${input.brand.tagline ? `<div style="font-size:12px;color:#64748b;">${escapeHtml(input.brand.tagline)}</div>` : ""}
            </div>
          </div>
          ${sections}
          <div style="margin-top:28px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
            ${footer}
          </div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
