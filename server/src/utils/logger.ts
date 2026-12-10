import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
/** Repo-root `logs/` — gitignored; one file per day. */
const logsDir = path.resolve(__dirname, "../../../logs");

function ensureLogsDir() {
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }
}

function stamp() {
  return new Date().toISOString();
}

function dayFile() {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return path.join(logsDir, `documind-${y}-${m}-${day}.log`);
}

function serialize(meta?: unknown): string {
  if (meta === undefined) return "";
  if (meta instanceof Error) {
    return ` ${meta.message}${meta.stack ? `\n${meta.stack}` : ""}`;
  }
  try {
    return ` ${JSON.stringify(meta)}`;
  } catch {
    return ` ${String(meta)}`;
  }
}

function write(level: string, message: string, meta?: unknown) {
  ensureLogsDir();
  const line = `[${stamp()}] ${level.toUpperCase()} ${message}${serialize(meta)}\n`;
  try {
    fs.appendFileSync(dayFile(), line, "utf8");
  } catch {
    // Never crash the API because logging failed.
  }

  if (level === "error") {
    console.error(message, meta ?? "");
  } else if (level === "warn") {
    console.warn(message, meta ?? "");
  } else {
    console.log(message, meta ?? "");
  }
}

/**
 * Structured app logger — console + dated files under repo `logs/`.
 * Prefer this over raw console.* in services/middleware.
 */
export const logger = {
  info(message: string, meta?: unknown) {
    write("info", message, meta);
  },
  warn(message: string, meta?: unknown) {
    write("warn", message, meta);
  },
  error(message: string, meta?: unknown) {
    write("error", message, meta);
  },
  logsDir,
};
