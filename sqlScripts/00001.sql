-- 00001 — Bootstrap SchemaVersion audit table + CheckSchemaVersion gate
-- Author: ameenpa05@gmail.com
-- Reason: Introduce append-only schema versioning for DocuMind AI

-- First script: no CheckSchemaVersion yet (table does not exist).
-- apply-schema.js allows 00001 without a prior SchemaVersion row.

START TRANSACTION;

CREATE TABLE IF NOT EXISTS "SchemaVersion" (
  "version"   INTEGER PRIMARY KEY,
  "author"    TEXT NOT NULL,
  "reason"    TEXT NOT NULL,
  "appliedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE PROCEDURE "CheckSchemaVersion"(expected INTEGER)
LANGUAGE plpgsql
AS $$
DECLARE
  current_max INTEGER;
BEGIN
  SELECT COALESCE(MAX("version"), 0) INTO current_max FROM "SchemaVersion";

  IF current_max IS DISTINCT FROM (expected - 1) THEN
    RAISE EXCEPTION
      'SchemaVersion mismatch: CheckSchemaVersion(%) requires current MAX=% , found %',
      expected, expected - 1, current_max;
  END IF;
END;
$$;

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  1,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — bootstrap SchemaVersion + CheckSchemaVersion'
);

COMMIT;
