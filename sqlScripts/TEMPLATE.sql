-- =============================================================================
-- TEMPLATE — copy to sqlScripts/00NNN.sql (next = MAX(version)+1 from SchemaVersion)
-- =============================================================================
-- Rules:
-- 1. CALL "CheckSchemaVersion"(N);     -- DB must be exactly at N-1
-- 2. START TRANSACTION;
-- 3. … DDL/DML …
-- 4. INSERT INTO "SchemaVersion" (version, author, reason) VALUES (...);
-- 5. COMMIT;
--
-- One script = one logical change. Ship SQL + app code (+ Prisma schema sync) together.
-- Do not use MySQL DELIMITER. Prefer plain PostgreSQL statements.
-- =============================================================================

CALL "CheckSchemaVersion"(NNN);

START TRANSACTION;

-- >>> Your DDL/DML here <<<

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  NNN,
  'you@example.com',
  'https://github.com/AmeenPashaA/documind-ai/issues/NNN — short reason'
);

COMMIT;
