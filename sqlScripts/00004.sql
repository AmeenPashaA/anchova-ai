-- 00004 — Grounded RAG quality + structured intelligence + document compare
-- Differentiator vs open AI chats / other open agents: private corpus, evidence scores, refusals, structured extract, A/B policy compare
-- Author: ameenpa05@gmail.com

CALL "CheckSchemaVersion"(4);

START TRANSACTION;

ALTER TABLE "Document"
  ADD COLUMN IF NOT EXISTS "structuredInsights" JSONB;

ALTER TABLE "ChatMessage"
  ADD COLUMN IF NOT EXISTS "confidenceScore" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "grounded" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "retrievalMeta" JSONB,
  ADD COLUMN IF NOT EXISTS "strictMode" BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS "CompareExchange" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "documentAId" TEXT NOT NULL,
  "documentBId" TEXT NOT NULL,
  "question" TEXT NOT NULL,
  "answer" TEXT NOT NULL,
  "citations" JSONB,
  "confidenceScore" DOUBLE PRECISION,
  "grounded" BOOLEAN,
  "retrievalMeta" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CompareExchange_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CompareExchange_userId_createdAt_idx"
  ON "CompareExchange"("userId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CompareExchange_userId_fkey') THEN
    ALTER TABLE "CompareExchange"
      ADD CONSTRAINT "CompareExchange_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CompareExchange_documentAId_fkey') THEN
    ALTER TABLE "CompareExchange"
      ADD CONSTRAINT "CompareExchange_documentAId_fkey"
      FOREIGN KEY ("documentAId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CompareExchange_documentBId_fkey') THEN
    ALTER TABLE "CompareExchange"
      ADD CONSTRAINT "CompareExchange_documentBId_fkey"
      FOREIGN KEY ("documentBId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  4,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/anchova-ai — grounded confidence, structured insights, compare-two-docs'
);

COMMIT;
