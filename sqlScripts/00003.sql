-- 00003 — Document insights (summary + suggested questions) and answer feedback
-- Author: ameenpa05@gmail.com
-- Reason: Real-world product features for portfolio demos (insights + quality loop)

CALL "CheckSchemaVersion"(3);

START TRANSACTION;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AnswerFeedback') THEN
    CREATE TYPE "AnswerFeedback" AS ENUM ('helpful', 'not_helpful');
  END IF;
END
$$;

ALTER TABLE "Document"
  ADD COLUMN IF NOT EXISTS "summary" TEXT,
  ADD COLUMN IF NOT EXISTS "suggestedQuestions" JSONB;

ALTER TABLE "ChatMessage"
  ADD COLUMN IF NOT EXISTS "feedback" "AnswerFeedback";

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  3,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — document summary/suggestions + answer feedback'
);

COMMIT;
