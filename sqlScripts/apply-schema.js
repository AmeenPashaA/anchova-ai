#!/usr/bin/env node
/**
 * Deploy-time schema applier (PostgreSQL).
 *
 * Usage (from repo root, after server/.env exists):
 *   node sqlScripts/apply-schema.js
 *
 * Behaviour:
 * - Reads DATABASE_URL from server/.env (same credentials as the app)
 * - Reads MAX(version) from "SchemaVersion" (0 if missing)
 * - Applies pending sqlScripts/NNNNN.sql files in order (ignores TEMPLATE.sql)
 * - Requires consecutive numbers (current+1, current+2, …) — gaps fail
 * - Rejects client-only DELIMITER (MySQL habit; not valid here)
 * - On any error → exit 1 (do not restart the app)
 *
 * Convention: CI/servers own apply before process restart.
 * Local runs are allowed for this portfolio project when you intentionally own the risk.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const scriptsDir = __dirname;

loadEnv({ path: path.join(repoRoot, "server", ".env") });

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL missing. Copy server/.env.example → server/.env first.");
  process.exit(1);
}

const FILE_RE = /^(\d{5})\.sql$/;

function listMigrationFiles() {
  return fs
    .readdirSync(scriptsDir)
    .filter((name) => FILE_RE.test(name))
    .map((name) => {
      const version = Number(name.slice(0, 5));
      return { version, name, fullPath: path.join(scriptsDir, name) };
    })
    .sort((a, b) => a.version - b.version);
}

async function getCurrentVersion(client) {
  const exists = await client.query(`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'SchemaVersion'
    ) AS present
  `);

  if (!exists.rows[0]?.present) {
    return 0;
  }

  const result = await client.query(`SELECT COALESCE(MAX("version"), 0)::int AS max FROM "SchemaVersion"`);
  return Number(result.rows[0].max) || 0;
}

function assertNoDelimiter(sql, fileName) {
  if (/^\s*DELIMITER\b/im.test(sql) || /\n\s*DELIMITER\b/im.test(sql)) {
    throw new Error(
      `${fileName} contains DELIMITER — client-only syntax cannot be applied by this runner. Rewrite as plain PostgreSQL.`,
    );
  }
}

async function main() {
  const files = listMigrationFiles();
  if (files.length === 0) {
    console.error("No numbered sqlScripts/NNNNN.sql files found.");
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();

  try {
    const current = await getCurrentVersion(client);
    console.log(`Current SchemaVersion MAX = ${current}`);

    const pending = files.filter((f) => f.version > current);
    if (pending.length === 0) {
      console.log("No pending schema scripts. Schema is up to date.");
      return;
    }

    // Require consecutive sequence starting at current+1
    for (let i = 0; i < pending.length; i++) {
      const expected = current + 1 + i;
      if (pending[i].version !== expected) {
        throw new Error(
          `Gap in schema scripts: expected ${String(expected).padStart(5, "0")}.sql next, found ${pending[i].name}`,
        );
      }
    }

    // Also ensure no higher gap vs all files on disk relative to current
    const expectedSet = new Set(pending.map((p) => p.version));
    for (const f of files) {
      if (f.version > current && !expectedSet.has(f.version)) {
        throw new Error(`Unexpected pending file selection for ${f.name}`);
      }
    }

    let lastApplied = current;
    for (const file of pending) {
      const sql = fs.readFileSync(file.fullPath, "utf8");
      assertNoDelimiter(sql, file.name);

      console.log(`→ Applying ${file.name} …`);
      try {
        await client.query(sql);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        throw new Error(`Failed applying ${file.name}: ${message}`);
      }

      const after = await getCurrentVersion(client);
      if (after !== file.version) {
        throw new Error(
          `${file.name} ran but SchemaVersion MAX is ${after}, expected ${file.version}. Did the script INSERT the version row?`,
        );
      }

      lastApplied = after;
      console.log(`✓ Applied ${file.name} (SchemaVersion=${after})`);
    }

    const finalMax = await getCurrentVersion(client);
    if (finalMax !== lastApplied) {
      throw new Error(`Final SchemaVersion MAX ${finalMax} does not match last applied ${lastApplied}`);
    }

    console.log(`Schema apply complete. SchemaVersion MAX = ${finalMax}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
