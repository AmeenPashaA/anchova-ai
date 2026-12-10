#!/usr/bin/env bash
# Install local PostgreSQL + matching pgvector on Ubuntu and create the DocuMind database.
# Run once with: bash scripts/setup-postgres.sh
# This machine uses the apt `postgresql` metapackage (currently PG 19) + postgresql-N-pgvector.
set -euo pipefail

DB_NAME="${DB_NAME:-documind}"
DB_USER="${DB_USER:-documind}"
DB_PASSWORD="${DB_PASSWORD:-documind_dev}"

echo "==> Installing PostgreSQL + pgvector (requires sudo)..."
sudo DEBIAN_FRONTEND=noninteractive apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y \
  postgresql \
  postgresql-contrib

# Detect the online cluster major version (e.g. 19) and install matching pgvector
PG_MAJOR="$(pg_lsclusters -h 2>/dev/null | awk '$4=="online" {print $1; exit}')"
if [[ -z "${PG_MAJOR}" ]]; then
  PG_MAJOR="$(psql --version 2>/dev/null | grep -oE '[0-9]+' | head -1 || true)"
fi
if [[ -z "${PG_MAJOR}" ]]; then
  PG_MAJOR="19"
fi

echo "==> Installing postgresql-${PG_MAJOR}-pgvector..."
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y "postgresql-${PG_MAJOR}-pgvector"

echo "==> Ensuring PostgreSQL is running..."
sudo systemctl enable --now postgresql

echo "==> Creating role and database..."
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${DB_USER}') THEN
    CREATE ROLE ${DB_USER} LOGIN PASSWORD '${DB_PASSWORD}';
  ELSE
    ALTER ROLE ${DB_USER} WITH LOGIN PASSWORD '${DB_PASSWORD}';
  END IF;
END
\$\$;

SELECT 'CREATE DATABASE ${DB_NAME} OWNER ${DB_USER}'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '${DB_NAME}')\gexec

GRANT ALL PRIVILEGES ON DATABASE ${DB_NAME} TO ${DB_USER};
SQL

echo "==> Enabling pgvector extension..."
sudo -u postgres psql -d "${DB_NAME}" -v ON_ERROR_STOP=1 <<SQL
CREATE EXTENSION IF NOT EXISTS vector;
GRANT ALL ON SCHEMA public TO ${DB_USER};
ALTER DATABASE ${DB_NAME} OWNER TO ${DB_USER};
SQL

# Allow password auth on local connections for the app user
PG_HBA="$(sudo -u postgres psql -tA -c "SHOW hba_file")"
if ! sudo grep -q "documind" "${PG_HBA}" 2>/dev/null; then
  echo "==> Adding local scram-sha-256 auth for ${DB_USER}..."
  sudo sed -i "1i# DocuMind AI\nhost    ${DB_NAME}    ${DB_USER}    127.0.0.1/32    scram-sha-256\nhost    ${DB_NAME}    ${DB_USER}    ::1/128         scram-sha-256" "${PG_HBA}"
  sudo systemctl reload postgresql
fi

echo ""
echo "PostgreSQL ${PG_MAJOR} + pgvector ready."
echo "DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@127.0.0.1:5432/${DB_NAME}?schema=public"
echo ""
echo "Verify with: psql \"postgresql://${DB_USER}:${DB_PASSWORD}@127.0.0.1:5432/${DB_NAME}\" -c 'SELECT extname FROM pg_extension WHERE extname = '\\''vector'\\'';'"
