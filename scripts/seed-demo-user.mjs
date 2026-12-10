#!/usr/bin/env node
/**
 * Idempotent demo user for local interviews.
 * Credentials are documented in docs/DEMO-CREDENTIALS.md (not a secret for portfolio demos).
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import bcrypt from "bcryptjs";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(__dirname, "../server/.env") });

const DEMO = {
  email: "demo@documind.local",
  name: "Demo User",
  password: "DemoPass123!",
};

function isAdminEmail(email) {
  const list = String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL missing — set server/.env");
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: url });
  await client.connect();

  const existing = await client.query(`SELECT id FROM "User" WHERE email = $1`, [DEMO.email]);
  const passwordHash = await bcrypt.hash(DEMO.password, 12);
  const role = isAdminEmail(DEMO.email) ? "ADMIN" : "USER";

  // Role policy matches auth: promote when listed in ADMIN_EMAILS; demo stays USER otherwise.
  // Always clear disabledAt so seed restores a usable login after admin soft-disable tests.
  if (existing.rowCount > 0) {
    await client.query(
      `UPDATE "User" SET name = $1, "passwordHash" = $2, role = $3, "disabledAt" = NULL, "updatedAt" = NOW() WHERE email = $4`,
      [DEMO.name, passwordHash, role, DEMO.email],
    );
    console.log(`Updated demo user: ${DEMO.email} (${role})`);
  } else {
    // cuid-like id without adding @paralleldrive/cuid2 dep
    const id = `demo${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    await client.query(
      `INSERT INTO "User" (id, email, name, "passwordHash", role, plan, "creditBalance", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, 'BASIC', 3, NOW(), NOW())`,
      [id, DEMO.email, DEMO.name, passwordHash, role],
    );
    console.log(`Created demo user: ${DEMO.email} (${role})`);
  }

  await client.end();
  console.log(`Password: ${DEMO.password}`);
  console.log("See docs/DEMO-CREDENTIALS.md");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
