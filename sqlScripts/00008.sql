-- 00008 — User profile avatar
-- Author: ameenpa05@gmail.com

CALL "CheckSchemaVersion"(8);

START TRANSACTION;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT;

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  8,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — user profile avatarUrl for nav + profile edit'
);

COMMIT;
