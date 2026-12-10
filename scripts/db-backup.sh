#!/usr/bin/env bash
# Create a dated PostgreSQL backup under dbBackups/
# Usage (from repo root): bash scripts/db-backup.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${ROOT}/server/.env"
OUT_DIR="${ROOT}/dbBackups"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing server/.env — copy server/.env.example first." >&2
  exit 1
fi

# shellcheck disable=SC1090
set -a
# Load KEY=VALUE lines (ignore comments / blanks)
while IFS= read -r line || [[ -n "$line" ]]; do
  [[ "$line" =~ ^[[:space:]]*# ]] && continue
  [[ -z "${line//[[:space:]]/}" ]] && continue
  export "$line"
done < "$ENV_FILE"
set +a

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is not set in server/.env" >&2
  exit 1
fi

# Prisma URLs may include ?schema=public — pg_dump rejects that query param.
DUMP_URL="${DATABASE_URL%%\?*}"

mkdir -p "$OUT_DIR"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
OUT_FILE="${OUT_DIR}/documind-${STAMP}.sql"

echo "Backing up to ${OUT_FILE} …"
pg_dump "$DUMP_URL" --no-owner --no-acl -F p -f "$OUT_FILE"
# Keep a rolling "latest" pointer for quick restore demos
cp -f "$OUT_FILE" "${OUT_DIR}/documind-latest.sql"
echo "OK: ${OUT_FILE}"
echo "Also wrote: ${OUT_DIR}/documind-latest.sql"
ls -lh "$OUT_FILE"
