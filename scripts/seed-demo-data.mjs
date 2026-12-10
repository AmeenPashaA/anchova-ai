#!/usr/bin/env node
/**
 * Idempotent portfolio demo dataset for DocuMind.
 * - Ensures demo + companion users
 * - Uploads sample PDFs via live API (real ingest + embeddings when OpenRouter is set)
 * - Seeds collections, chat, bookmarks, playbooks, evidence, brand kit, recipients,
 *   campaigns, activity, saved searches, compare, and custom playbooks
 *
 * Usage (API should be running for PDF ingest):
 *   npm run seed:demo-data
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { config as loadEnv } from "dotenv";
import bcrypt from "bcryptjs";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
loadEnv({ path: path.resolve(ROOT, "server/.env") });

const API = process.env.SEED_API_URL || "http://127.0.0.1:4000/api";
const SAMPLES = path.join(ROOT, "samples");

const DEMO = {
  email: "demo@documind.local",
  name: "Avery Cole",
  password: "DemoPass123!",
};

const COMPANIONS = [
  {
    email: "priya.nair@northwind.example",
    name: "Priya Nair",
    plan: "PREMIUM",
    creditBalance: 18,
    role: "USER",
  },
  {
    email: "marcus.chen@fabrikam.example",
    name: "Marcus Chen",
    plan: "BASIC",
    creditBalance: 5,
    role: "USER",
  },
  {
    email: "jordan.ellis@contoso.example",
    name: "Jordan Ellis",
    plan: "BASIC",
    creditBalance: 3,
    role: "USER",
  },
  {
    email: "inactive.vendor@example.com",
    name: "Riley Quinn",
    plan: "BASIC",
    creditBalance: 0,
    role: "USER",
    disabled: true,
  },
];

const SAMPLE_DOCS = [
  {
    file: "acme-msa-v1.pdf",
    title: "Acme Cloud MSA v1",
    tags: ["msa", "vendor", "acme", "legacy"],
    favorite: false,
    pinned: true,
  },
  {
    file: "acme-msa-v2.pdf",
    title: "Acme Cloud MSA v2",
    tags: ["msa", "vendor", "acme", "current"],
    favorite: true,
    pinned: true,
  },
  {
    file: "contoso-employee-handbook.pdf",
    title: "Contoso Employee Handbook",
    tags: ["hr", "policy", "handbook"],
    favorite: true,
    pinned: false,
  },
];

function id(prefix = "seed") {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function daysAgo(n, hour = 10) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(hour, 15 + (n % 20), 0, 0);
  return d;
}

async function api(method, pathName, { token, body, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = undefined;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${API}${pathName}`, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const msg = json?.message || json?.code || res.statusText;
    throw new Error(`${method} ${pathName} → ${res.status} ${msg}`);
  }
  return json;
}

async function ensureUser(client, user) {
  const passwordHash = await bcrypt.hash(user.password || "DemoPass123!", 12);
  const role = user.role || "USER";
  const plan = user.plan || "BASIC";
  const creditBalance = user.creditBalance ?? 3;
  const existing = await client.query(`SELECT id FROM "User" WHERE email = $1`, [user.email]);
  if (existing.rowCount > 0) {
    const uid = existing.rows[0].id;
    await client.query(
      `UPDATE "User"
       SET name = $1, "passwordHash" = $2, role = $3, plan = $4::"Plan",
           "creditBalance" = $5, "disabledAt" = $6, "premiumGrantedAt" = $7, "updatedAt" = NOW()
       WHERE id = $8`,
      [
        user.name,
        passwordHash,
        role,
        plan,
        creditBalance,
        user.disabled ? new Date() : null,
        plan === "PREMIUM" ? new Date() : null,
        uid,
      ],
    );
    return uid;
  }
  const uid = id("user");
  await client.query(
    `INSERT INTO "User"
      (id, email, name, "passwordHash", role, plan, "creditBalance", "premiumGrantedAt", "disabledAt", "createdAt", "updatedAt")
     VALUES ($1,$2,$3,$4,$5,$6::"Plan",$7,$8,$9,NOW(),NOW())`,
    [
      uid,
      user.email,
      user.name,
      passwordHash,
      role,
      plan,
      creditBalance,
      plan === "PREMIUM" ? new Date() : null,
      user.disabled ? new Date() : null,
    ],
  );
  await client.query(
    `INSERT INTO "CreditLedger"
      (id, "userId", delta, "balanceAfter", reason, action, meta, "createdAt")
     VALUES ($1,$2,$3,$3,'SIGNUP_GRANT',NULL,'{"via":"seed-demo-data"}'::jsonb,NOW())`,
    [id("led"), uid, creditBalance],
  );
  return uid;
}

async function waitReady(token, docId, label) {
  for (let i = 0; i < 60; i++) {
    const res = await api("GET", `/documents/${docId}`, { token });
    const doc = res.data?.document || res.data;
    const status = doc?.status;
    process.stdout.write(`\r  ${label}: ${status || "…"}   `);
    if (status === "READY") {
      process.stdout.write("\n");
      return doc;
    }
    if (status === "FAILED") {
      process.stdout.write("\n");
      throw new Error(`${label} failed: ${doc?.errorMessage || "unknown"}`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  process.stdout.write("\n");
  throw new Error(`Timed out waiting for ${label}`);
}

async function ensureDocuments(token, userId, client) {
  const list = await api("GET", "/documents", { token });
  const existing = list.data?.documents || list.data || [];
  const byOriginal = new Map(existing.map((d) => [d.originalName || d.title, d]));

  const docs = {};
  for (const sample of SAMPLE_DOCS) {
    const filePath = path.join(SAMPLES, sample.file);
    if (!fs.existsSync(filePath)) throw new Error(`Missing sample: ${filePath}`);

    let doc = byOriginal.get(sample.file) || byOriginal.get(sample.title);
    if (doc && doc.status === "FAILED") {
      console.log(`Removing FAILED ${sample.file} for re-upload…`);
      await api("DELETE", `/documents/${doc.id}`, { token });
      doc = null;
    }
    if (!doc) {
      console.log(`Uploading ${sample.file}…`);
      // curl multipart is binary-safe; Node FormData/File uploads corrupted these tiny PDFs
      const curl = spawnSync(
        "curl",
        [
          "-sS",
          "-X",
          "POST",
          `${API}/documents`,
          "-H",
          `Authorization: Bearer ${token}`,
          "-F",
          `file=@${filePath};type=application/pdf`,
        ],
        { encoding: "utf8" },
      );
      if (curl.status !== 0) {
        throw new Error(`Upload curl failed: ${curl.stderr || curl.stdout}`);
      }
      const uploaded = JSON.parse(curl.stdout);
      if (!uploaded.success) {
        throw new Error(uploaded.message || `Upload failed for ${sample.file}`);
      }
      doc = uploaded.data?.document || uploaded.data;
      doc = await waitReady(token, doc.id, sample.file);
    } else if (doc.status !== "READY") {
      doc = await waitReady(token, doc.id, sample.file);
    } else {
      console.log(`Already READY: ${sample.file}`);
    }

    await client.query(
      `UPDATE "Document"
       SET title = $1,
           tags = $2::jsonb,
           "isFavorite" = $3,
           "isPinned" = $4,
           "lastOpenedAt" = $5,
           "updatedAt" = NOW()
       WHERE id = $6 AND "userId" = $7`,
      [
        sample.title,
        JSON.stringify(sample.tags),
        sample.favorite,
        sample.pinned,
        daysAgo(sample.file.includes("v2") ? 0 : 1, 14),
        doc.id,
        userId,
      ],
    );

    // Enrich insights if thin
    const detail = await client.query(
      `SELECT summary, "structuredInsights", "suggestedQuestions", "healthScore"
       FROM "Document" WHERE id = $1`,
      [doc.id],
    );
    const row = detail.rows[0];
    if (!row?.structuredInsights || !row.summary) {
      const insights = insightsFor(sample.file);
      await client.query(
        `UPDATE "Document"
         SET summary = COALESCE(summary, $1),
             "suggestedQuestions" = COALESCE("suggestedQuestions", $2::jsonb),
             "structuredInsights" = COALESCE("structuredInsights", $3::jsonb),
             "healthScore" = COALESCE("healthScore", $4),
             "updatedAt" = NOW()
         WHERE id = $5`,
        [
          insights.summary,
          JSON.stringify(insights.suggestedQuestions),
          JSON.stringify(insights.structuredInsights),
          insights.healthScore,
          doc.id,
        ],
      );
    }

    docs[sample.file] = { ...doc, title: sample.title, id: doc.id };
  }
  return docs;
}

function insightsFor(file) {
  if (file.includes("handbook")) {
    return {
      summary:
        "Contoso Retail’s employee handbook covers PTO, hybrid work, conduct, grievance channels, and notice rules for US-based staff.",
      suggestedQuestions: [
        "What leave and PTO entitlements are described?",
        "How are remote work / hybrid expectations defined?",
        "What is the disciplinary or termination process?",
      ],
      structuredInsights: {
        parties: ["Contoso Retail LLC (Employer)", "Employees (US)"],
        deadlines: [
          { label: "Annual PTO accrual review", date: "January 1 each year" },
          { label: "Resignation notice", date: "14 days" },
        ],
        obligations: [
          "Report workplace concerns via HR or ethics hotline",
          "Follow hybrid attendance policy for hub offices",
        ],
        risks: ["At-will employment framing", "Social media policy enforcement"],
      },
      healthScore: 0.86,
    };
  }
  if (file.includes("v2")) {
    return {
      summary:
        "Updated Acme Cloud ↔ Contoso MSA with clearer refund window, 60-day non-renewal notice, SLA credits, and 72-hour breach notification.",
      suggestedQuestions: [
        "What is the refund window for enterprise plans?",
        "What breach notification timeline applies?",
        "How do SLA service credits work?",
      ],
      structuredInsights: {
        parties: ["Acme Cloud Inc. (Provider)", "Contoso Retail LLC (Customer)"],
        deadlines: [
          { label: "Effective Date", date: "March 1, 2025" },
          { label: "Non-renewal notice", date: "60 days before term end" },
          { label: "Refund window", date: "45 days from start" },
          { label: "Breach notification", date: "72 hours" },
        ],
        obligations: [
          "Provider stores Customer data in US regions",
          "Provider indemnifies Customer for IP claims",
        ],
        risks: ["Liability capped at trailing 12-month fees", "No consequential damages"],
      },
      healthScore: 0.92,
    };
  }
  return {
    summary:
      "Original Acme Cloud ↔ Contoso MSA covering term, fees, liability, confidentiality, and basic renewal terms under Delaware law.",
    suggestedQuestions: [
      "Who are the contracting parties and governing law?",
      "What is the initial term and renewal?",
      "What liability caps apply?",
    ],
    structuredInsights: {
      parties: ["Acme Cloud Inc. (Provider)", "Contoso Retail LLC (Customer)"],
      deadlines: [
        { label: "Effective Date", date: "January 15, 2025" },
        { label: "Termination notice", date: "90 days" },
        { label: "Refund window", date: "30 days from start" },
      ],
      obligations: ["Confidentiality survives three years after termination"],
      risks: ["Aggregate liability capped at fees paid in prior twelve months"],
    },
    healthScore: 0.84,
  };
}

async function ensureNotes(client, docs) {
  const v2 = docs["acme-msa-v2.pdf"];
  const handbook = docs["contoso-employee-handbook.pdf"];
  const notes = [
    {
      documentId: v2.id,
      content: "Legal: confirm 45-day refund window matches Contoso procurement checklist before Q2 renewals.",
    },
    {
      documentId: v2.id,
      content: "Security: 72-hour breach SLA is acceptable — mirror in vendor risk register.",
    },
    {
      documentId: handbook.id,
      content: "HRBP note: hybrid hub days still differ by region — flag for manager FAQ.",
    },
  ];
  for (const n of notes) {
    const exists = await client.query(
      `SELECT id FROM "DocumentNote" WHERE "documentId" = $1 AND content = $2 LIMIT 1`,
      [n.documentId, n.content],
    );
    if (exists.rowCount) continue;
    await client.query(
      `INSERT INTO "DocumentNote" (id, "documentId", content, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$4)`,
      [id("note"), n.documentId, n.content, daysAgo(2)],
    );
  }
}

async function ensureChat(client, userId, docs) {
  const v2 = docs["acme-msa-v2.pdf"];
  const existing = await client.query(
    `SELECT count(*)::int AS n FROM "ChatMessage" WHERE "documentId" = $1`,
    [v2.id],
  );
  if (existing.rows[0].n > 0) return;

  const userMsg = id("msg");
  const asstMsg = id("msg");
  await client.query(
    `INSERT INTO "ChatMessage"
      (id, "documentId", role, content, citations, "confidenceScore", grounded, "retrievalMeta", "strictMode", "createdAt")
     VALUES
      ($1,$3,'user',$4,NULL,NULL,NULL,NULL,true,$8),
      ($2,$3,'assistant',$5,$6::jsonb,$7,true,$9::jsonb,true,$10)`,
    [
      userMsg,
      asstMsg,
      v2.id,
      "What is the refund window for enterprise plans?",
      "Under the Acme Cloud MSA v2, Contoso may request a refund within 45 days of the contract start date for unused prepaid fees, subject to written notice to Acme billing.",
      JSON.stringify([
        {
          chunkIndex: 0,
          pageNumber: 1,
          excerpt: "Refund Window: forty-five (45) days from the Effective Date…",
          score: 0.91,
        },
      ]),
      0.88,
      daysAgo(1, 11),
      JSON.stringify({
        topDistance: 0.31,
        evidence: [{ chunkIndex: 0, distance: 0.31, relevance: 0.91 }],
      }),
      daysAgo(1, 11),
    ],
  );

  await client.query(
    `INSERT INTO "AnswerBookmark" (id, "userId", "documentId", "messageId", label, "createdAt")
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT DO NOTHING`,
    [id("bm"), userId, v2.id, asstMsg, "Refund window — MSA v2", daysAgo(1, 12)],
  );
}

async function ensurePlaybookEvidence(client, userId, docs) {
  const v2 = docs["acme-msa-v2.pdf"];
  const handbook = docs["contoso-employee-handbook.pdf"];

  const pbExists = await client.query(
    `SELECT id FROM "PlaybookRun" WHERE "userId" = $1 AND "documentId" = $2 AND "playbookKey" = 'legal_contract_review' LIMIT 1`,
    [userId, v2.id],
  );
  if (!pbExists.rowCount) {
    await client.query(
      `INSERT INTO "PlaybookRun"
        (id, "userId", "documentId", "playbookKey", title, results, summary, "createdAt")
       VALUES ($1,$2,$3,'legal_contract_review',$4,$5::jsonb,$6,$7)`,
      [
        id("pbr"),
        userId,
        v2.id,
        "Legal contract review",
        JSON.stringify([
          {
            question: "Who are the contracting parties and what is the governing law?",
            answer:
              "Acme Cloud Inc. (Provider) and Contoso Retail LLC (Customer); governing law is the State of Delaware.",
            grounded: true,
            confidenceScore: 0.9,
          },
          {
            question: "What is the term, renewal, and termination notice period?",
            answer:
              "Initial twelve-month term with auto-renewal; non-renewal notice is 60 days before term end.",
            grounded: true,
            confidenceScore: 0.86,
          },
          {
            question: "What are the limitation of liability and indemnity clauses?",
            answer:
              "Aggregate liability capped at fees paid in the twelve months preceding a claim; Provider indemnifies Customer for IP infringement claims.",
            grounded: true,
            confidenceScore: 0.84,
          },
        ]),
        "Legal diligence on MSA v2: parties/Delaware clear; renewal notice tightened vs v1; liability still capped at trailing fees.",
        daysAgo(2, 16),
      ],
    );
  }

  const evExists = await client.query(
    `SELECT id FROM "EvidencePack" WHERE "userId" = $1 AND "documentId" = $2 LIMIT 1`,
    [userId, v2.id],
  );
  if (!evExists.rowCount) {
    await client.query(
      `INSERT INTO "EvidencePack" (id, "userId", "documentId", title, payload, "createdAt")
       VALUES ($1,$2,$3,$4,$5::jsonb,$6)`,
      [
        id("ev"),
        userId,
        v2.id,
        "Acme MSA v2 — Q2 renewal evidence pack",
        JSON.stringify({
          documentTitle: "Acme Cloud MSA v2",
          generatedFor: "Contoso procurement / legal",
          highlights: [
            "45-day refund window",
            "60-day non-renewal notice",
            "72-hour breach notification",
            "US-only data residency",
          ],
          sources: ["structuredInsights", "chat", "playbook:legal_contract_review"],
        }),
        daysAgo(1, 17),
      ],
    );
  }

  const hrPb = await client.query(
    `SELECT id FROM "PlaybookRun" WHERE "userId" = $1 AND "documentId" = $2 AND "playbookKey" = 'hr_policy_audit' LIMIT 1`,
    [userId, handbook.id],
  );
  if (!hrPb.rowCount) {
    await client.query(
      `INSERT INTO "PlaybookRun"
        (id, "userId", "documentId", "playbookKey", title, results, summary, "createdAt")
       VALUES ($1,$2,$3,'hr_policy_audit',$4,$5::jsonb,$6,$7)`,
      [
        id("pbr"),
        userId,
        handbook.id,
        "HR policy audit",
        JSON.stringify([
          {
            question: "What leave and PTO entitlements are described?",
            answer: "Handbook outlines accrued PTO bands by tenure plus company holidays for US employees.",
            grounded: true,
            confidenceScore: 0.82,
          },
          {
            question: "How are remote work / hybrid expectations defined?",
            answer: "Hybrid hub attendance expectations are defined for office-based roles; remote eligibility is role-dependent.",
            grounded: true,
            confidenceScore: 0.8,
          },
        ]),
        "HR audit: PTO and hybrid rules are present; confirm regional exceptions with People Ops.",
        daysAgo(3, 9),
      ],
    );
  }
}

async function ensureCollections(client, userId, docs) {
  async function upsertCollection(name, description, docFiles) {
    let row = await client.query(
      `SELECT id FROM "Collection" WHERE "userId" = $1 AND name = $2 LIMIT 1`,
      [userId, name],
    );
    let collectionId;
    if (row.rowCount) {
      collectionId = row.rows[0].id;
      await client.query(
        `UPDATE "Collection" SET description = $1, "updatedAt" = NOW() WHERE id = $2`,
        [description, collectionId],
      );
    } else {
      collectionId = id("col");
      await client.query(
        `INSERT INTO "Collection" (id, "userId", name, description, "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$5)`,
        [collectionId, userId, name, description, daysAgo(4)],
      );
    }
    for (const file of docFiles) {
      const docId = docs[file].id;
      await client.query(
        `INSERT INTO "CollectionDocument" (id, "collectionId", "documentId", "createdAt")
         VALUES ($1,$2,$3,$4)
         ON CONFLICT ("collectionId", "documentId") DO NOTHING`,
        [id("cd"), collectionId, docId, daysAgo(3)],
      );
    }
    return collectionId;
  }

  await upsertCollection(
    "Vendor MSAs — Acme",
    "Acme Cloud master service agreements under Contoso retail procurement.",
    ["acme-msa-v1.pdf", "acme-msa-v2.pdf"],
  );
  await upsertCollection(
    "People & workplace policies",
    "HR handbooks and workplace policy docs for Contoso managers.",
    ["contoso-employee-handbook.pdf"],
  );
}

async function ensureBrandAndCampaigns(client, userId, docs) {
  const v2 = docs["acme-msa-v2.pdf"];
  let brand = await client.query(`SELECT id FROM "BrandKit" WHERE "userId" = $1`, [userId]);
  let brandKitId;
  if (brand.rowCount) {
    brandKitId = brand.rows[0].id;
    await client.query(
      `UPDATE "BrandKit"
       SET "brandName" = $1, tagline = $2, "primaryColor" = $3, "accentColor" = $4,
           "footerHtml" = $5, "replyTo" = $6, "updatedAt" = NOW()
       WHERE id = $7`,
      [
        "Contoso Retail",
        "Reliable retail. Clear vendor partnerships.",
        "#0F766E",
        "#EA580C",
        "<p>Contoso Retail Vendor Comms · Please do not share externally.</p>",
        "vendor-comms@contoso.example",
        brandKitId,
      ],
    );
  } else {
    brandKitId = id("bk");
    await client.query(
      `INSERT INTO "BrandKit"
        (id, "userId", "brandName", tagline, "primaryColor", "accentColor", "footerHtml", "replyTo", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW(),NOW())`,
      [
        brandKitId,
        userId,
        "Contoso Retail",
        "Reliable retail. Clear vendor partnerships.",
        "#0F766E",
        "#EA580C",
        "<p>Contoso Retail Vendor Comms · Please do not share externally.</p>",
        "vendor-comms@contoso.example",
      ],
    );
  }

  const recipients = [
    { email: "alex.morgan@contoso.example", name: "Alex Morgan", tags: ["procurement", "stakeholder"] },
    { email: "samira.hassan@contoso.example", name: "Samira Hassan", tags: ["legal"] },
    { email: "devon.park@contoso.example", name: "Devon Park", tags: ["security"] },
    { email: "casey.brooks@northwind.example", name: "Casey Brooks", tags: ["partner"] },
  ];
  for (const r of recipients) {
    await client.query(
      `INSERT INTO "CampaignRecipient" (id, "userId", email, name, tags, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5::jsonb,NOW(),NOW())
       ON CONFLICT ("userId", email) DO UPDATE
         SET name = EXCLUDED.name, tags = EXCLUDED.tags, "updatedAt" = NOW()`,
      [id("rcpt"), userId, r.email, r.name, JSON.stringify(r.tags)],
    );
  }

  const campTitle = "Acme MSA v2 — refund & SLA update";
  let camp = await client.query(
    `SELECT id FROM "Campaign" WHERE "userId" = $1 AND title = $2 LIMIT 1`,
    [userId, campTitle],
  );
  const sections = [
    {
      id: "hero-1",
      type: "hero",
      headline: "Acme Cloud MSA v2 is live",
      body: "Contoso’s refreshed vendor MSA clarifies refund timing, renewal notice, and breach response — grounded in the signed PDF.",
      citationExcerpts: ["Refund Window: forty-five (45) days from the Effective Date"],
    },
    {
      id: "split-1",
      type: "splitLeft",
      headline: "What changed for renewals",
      body: "Non-renewal notice moves to 60 days. SLA credits and US data residency remain explicit obligations on Acme.",
      citationExcerpts: ["Non-renewal notice: sixty (60) days before the end of the then-current term"],
    },
    {
      id: "cta-1",
      type: "cta",
      headline: "Next step for stakeholders",
      body: "Review the evidence pack, then reply with any redlines before the Contoso Q2 vendor board.",
      citationExcerpts: [],
    },
  ];
  let campaignId;
  if (camp.rowCount) {
    campaignId = camp.rows[0].id;
    await client.query(
      `UPDATE "Campaign"
       SET subject = $1, status = 'READY'::"CampaignStatus", prompt = $2, "layoutKey" = 'mixed',
           sections = $3::jsonb, "brandKitId" = $4, "documentId" = $5, "updatedAt" = NOW()
       WHERE id = $6`,
      [
        "Action required: Acme MSA v2 refund & breach terms",
        "Announce MSA v2 changes: refund window, renewal notice, breach SLA — keep claims grounded in the PDF.",
        JSON.stringify(sections),
        brandKitId,
        v2.id,
        campaignId,
      ],
    );
  } else {
    campaignId = id("camp");
    await client.query(
      `INSERT INTO "Campaign"
        (id, "userId", "brandKitId", "documentId", title, subject, status, prompt, "layoutKey", sections, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'READY'::"CampaignStatus",$7,'mixed',$8::jsonb,$9,$9)`,
      [
        campaignId,
        userId,
        brandKitId,
        v2.id,
        campTitle,
        "Action required: Acme MSA v2 refund & breach terms",
        "Announce MSA v2 changes: refund window, renewal notice, breach SLA — keep claims grounded in the PDF.",
        JSON.stringify(sections),
        daysAgo(1, 18),
      ],
    );
  }

  const logExists = await client.query(
    `SELECT id FROM "CampaignSendLog" WHERE "campaignId" = $1 LIMIT 1`,
    [campaignId],
  );
  if (!logExists.rowCount) {
    for (const email of ["alex.morgan@contoso.example", "samira.hassan@contoso.example"]) {
      await client.query(
        `INSERT INTO "CampaignSendLog"
          (id, "campaignId", "recipientEmail", status, "providerMessageId", error, "createdAt")
         VALUES ($1,$2,$3,'logged',$4,NULL,$5)`,
        [id("csl"), campaignId, email, `demo-${id("msg")}`, daysAgo(0, 19)],
      );
    }
  }

  // Draft campaign for UI variety
  const draftTitle = "Handbook hybrid-work reminder (draft)";
  const draft = await client.query(
    `SELECT id FROM "Campaign" WHERE "userId" = $1 AND title = $2 LIMIT 1`,
    [userId, draftTitle],
  );
  if (!draft.rowCount) {
    await client.query(
      `INSERT INTO "Campaign"
        (id, "userId", "brandKitId", "documentId", title, subject, status, prompt, "layoutKey", sections, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'DRAFT'::"CampaignStatus",$7,'stacked','[]'::jsonb,$8,$8)`,
      [
        id("camp"),
        userId,
        brandKitId,
        docs["contoso-employee-handbook.pdf"].id,
        draftTitle,
        "Reminder: Contoso hybrid hub expectations",
        "Draft a short manager note about hybrid attendance from the handbook.",
        daysAgo(0, 8),
      ],
    );
  }
}

async function ensureCompare(client, userId, docs) {
  const a = docs["acme-msa-v1.pdf"];
  const b = docs["acme-msa-v2.pdf"];
  const exists = await client.query(
    `SELECT id FROM "CompareExchange"
     WHERE "userId" = $1 AND "documentAId" = $2 AND "documentBId" = $3 LIMIT 1`,
    [userId, a.id, b.id],
  );
  if (exists.rowCount) return;
  await client.query(
    `INSERT INTO "CompareExchange"
      (id, "userId", "documentAId", "documentBId", question, answer, citations,
       "confidenceScore", grounded, "retrievalMeta", "createdAt")
     VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,true,$9::jsonb,$10)`,
    [
      id("cmp"),
      userId,
      a.id,
      b.id,
      "How did the refund window and non-renewal notice change between MSA v1 and v2?",
      "MSA v1 allowed a 30-day refund window and a longer termination/non-renewal posture; MSA v2 extends the refund window to 45 days and sets non-renewal notice at 60 days before term end. Breach notification is also tightened to 72 hours in v2.",
      JSON.stringify([
        { document: "v1", excerpt: "Refund Window: thirty (30) days from contract start date" },
        { document: "v2", excerpt: "Refund Window: forty-five (45) days from the Effective Date" },
      ]),
      0.87,
      JSON.stringify({ mode: "compare", docs: [a.id, b.id] }),
      daysAgo(1, 15),
    ],
  );
}

async function ensureExtras(client, userId) {
  const searches = [
    { query: "breach notification", mode: "semantic" },
    { query: "refund window", mode: "keyword" },
    { query: "hybrid work", mode: "semantic" },
  ];
  for (const s of searches) {
    const exists = await client.query(
      `SELECT id FROM "SavedSearch" WHERE "userId" = $1 AND query = $2 AND mode = $3 LIMIT 1`,
      [userId, s.query, s.mode],
    );
    if (exists.rowCount) continue;
    await client.query(
      `INSERT INTO "SavedSearch" (id, "userId", query, mode, "createdAt")
       VALUES ($1,$2,$3,$4,$5)`,
      [id("ss"), userId, s.query, s.mode, daysAgo(2)],
    );
  }

  const cpTitle = "Vendor renewal checklist";
  const cp = await client.query(
    `SELECT id FROM "CustomPlaybook" WHERE "userId" = $1 AND title = $2 LIMIT 1`,
    [userId, cpTitle],
  );
  if (!cp.rowCount) {
    await client.query(
      `INSERT INTO "CustomPlaybook"
        (id, "userId", title, description, questions, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$6)`,
      [
        id("cpb"),
        userId,
        cpTitle,
        "Short Contoso procurement checklist for cloud vendor renewals.",
        JSON.stringify([
          "What is the refund or credit window?",
          "What notice is required to non-renew?",
          "Where must customer data be stored?",
          "What is the breach notification timeline?",
        ]),
        daysAgo(5),
      ],
    );
  }
}

async function ensureActivity(client, userId, docs) {
  const count = await client.query(
    `SELECT count(*)::int AS n FROM "ActivityEvent" WHERE "userId" = $1`,
    [userId],
  );
  if (count.rows[0].n >= 8) return;

  const events = [
    {
      type: "document_ready",
      summary: "Indexed Acme Cloud MSA v2",
      documentId: docs["acme-msa-v2.pdf"].id,
      at: daysAgo(5, 10),
    },
    {
      type: "document_ready",
      summary: "Indexed Acme Cloud MSA v1",
      documentId: docs["acme-msa-v1.pdf"].id,
      at: daysAgo(5, 11),
    },
    {
      type: "document_ready",
      summary: "Indexed Contoso Employee Handbook",
      documentId: docs["contoso-employee-handbook.pdf"].id,
      at: daysAgo(4, 12),
    },
    {
      type: "collection_created",
      summary: "Created collection Vendor MSAs — Acme",
      documentId: null,
      at: daysAgo(4, 13),
    },
    {
      type: "chat_answer",
      summary: "Answered refund window question on Acme Cloud MSA v2",
      documentId: docs["acme-msa-v2.pdf"].id,
      at: daysAgo(1, 11),
    },
    {
      type: "playbook_run",
      summary: "Ran Legal contract review on Acme Cloud MSA v2",
      documentId: docs["acme-msa-v2.pdf"].id,
      at: daysAgo(2, 16),
    },
    {
      type: "campaign_composed",
      summary: "Composed campaign Acme MSA v2 — refund & SLA update",
      documentId: docs["acme-msa-v2.pdf"].id,
      at: daysAgo(1, 18),
    },
    {
      type: "campaign_sent",
      summary: "Logged campaign send to Contoso stakeholders",
      documentId: docs["acme-msa-v2.pdf"].id,
      at: daysAgo(0, 19),
    },
  ];

  for (const e of events) {
    await client.query(
      `INSERT INTO "ActivityEvent"
        (id, "userId", "documentId", type, summary, meta, "createdAt")
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7)`,
      [
        id("act"),
        userId,
        e.documentId,
        e.type,
        e.summary,
        JSON.stringify({ via: "seed-demo-data" }),
        e.at,
      ],
    );
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL missing — set server/.env");
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  console.log("→ Users");
  const demoId = await ensureUser(client, {
    ...DEMO,
    plan: "PREMIUM",
    creditBalance: 24,
    role: "USER",
  });
  for (const u of COMPANIONS) {
    await ensureUser(client, { ...u, password: "DemoPass123!" });
    console.log(`  ${u.name} <${u.email}>`);
  }
  console.log(`  ${DEMO.name} <${DEMO.email}> (workspace owner)`);

  console.log("→ Auth + credits via API");
  let token;
  try {
    const login = await api("POST", "/auth/login", {
      body: { email: DEMO.email, password: DEMO.password },
    });
    token = login.data.token;
  } catch (err) {
    console.error("API login failed. Start the server (`npm run dev`) then re-run.");
    console.error(String(err.message || err));
    await client.end();
    process.exit(1);
  }

  try {
    await api("POST", "/billing/upgrade", { token });
  } catch {
    /* already premium */
  }
  try {
    await api("POST", "/billing/top-up", { token });
  } catch {
    /* ignore */
  }

  console.log("→ Documents (sample PDFs)");
  await client.query(
    `DELETE FROM "Document" WHERE "userId" = $1 AND status = 'FAILED'`,
    [demoId],
  );
  const docs = await ensureDocuments(token, demoId, client);

  console.log("→ Notes, chat, bookmarks");
  await ensureNotes(client, docs);
  await ensureChat(client, demoId, docs);

  console.log("→ Playbooks & evidence");
  await ensurePlaybookEvidence(client, demoId, docs);

  console.log("→ Collections");
  await ensureCollections(client, demoId, docs);

  console.log("→ Brand kit, recipients, campaigns");
  await ensureBrandAndCampaigns(client, demoId, docs);

  console.log("→ Compare, saved searches, custom playbook");
  await ensureCompare(client, demoId, docs);
  await ensureExtras(client, demoId);

  console.log("→ Activity feed");
  await ensureActivity(client, demoId, docs);

  await client.end();

  console.log("\nDemo dataset ready.");
  console.log(`Login: ${DEMO.email} / ${DEMO.password}`);
  console.log("Companion users also use password DemoPass123! (for Admin panel variety).");
  console.log("Open http://localhost:5173/login");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
