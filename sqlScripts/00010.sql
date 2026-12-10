-- 00010 — Operator admin: User.role + disabledAt
-- Author: ameenpa05@gmail.com

CALL "CheckSchemaVersion"(10);

START TRANSACTION;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'UserRole') THEN
    CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');
  END IF;
END
$$;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "role" "UserRole" NOT NULL DEFAULT 'USER';

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "disabledAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"("role");
CREATE INDEX IF NOT EXISTS "User_createdAt_idx" ON "User"("createdAt");

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  10,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — operator admin User.role + disabledAt'
);

COMMIT;
