-- 00009 — Basic/Premium plans + credit wallet + ledger
-- Author: ameenpa05@gmail.com

CALL "CheckSchemaVersion"(9);

START TRANSACTION;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'Plan') THEN
    CREATE TYPE "Plan" AS ENUM ('BASIC', 'PREMIUM');
  END IF;
END
$$;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "plan" "Plan" NOT NULL DEFAULT 'BASIC';

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "creditBalance" INTEGER NOT NULL DEFAULT 3;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "premiumGrantedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "CreditLedger" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "delta" INTEGER NOT NULL,
  "balanceAfter" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "action" TEXT,
  "meta" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CreditLedger_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CreditLedger_userId_createdAt_idx"
  ON "CreditLedger"("userId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CreditLedger_userId_fkey') THEN
    ALTER TABLE "CreditLedger"
      ADD CONSTRAINT "CreditLedger_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

-- Existing users keep BASIC with a starter wallet if somehow null (defaults cover new cols).
UPDATE "User"
SET "creditBalance" = 3
WHERE "creditBalance" IS NULL OR "creditBalance" < 0;

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  9,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — Basic/Premium credit wallet + CreditLedger'
);

COMMIT;
