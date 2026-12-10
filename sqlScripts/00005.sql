-- 00005 — Ten value modules: tags/favorites, glossary, sensitivity, notes,
-- bookmarks, playbook runs, evidence packs (search/deadlines/templates are API-only)
-- Author: ameenpa05@gmail.com

CALL "CheckSchemaVersion"(5);

START TRANSACTION;

ALTER TABLE "Document"
  ADD COLUMN IF NOT EXISTS "tags" JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "isFavorite" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "glossary" JSONB,
  ADD COLUMN IF NOT EXISTS "sensitivityReport" JSONB;

CREATE TABLE IF NOT EXISTS "DocumentNote" (
  "id" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DocumentNote_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "DocumentNote_documentId_createdAt_idx"
  ON "DocumentNote"("documentId", "createdAt");

CREATE TABLE IF NOT EXISTS "AnswerBookmark" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "messageId" TEXT NOT NULL,
  "label" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AnswerBookmark_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnswerBookmark_userId_messageId_key"
  ON "AnswerBookmark"("userId", "messageId");

CREATE INDEX IF NOT EXISTS "AnswerBookmark_userId_createdAt_idx"
  ON "AnswerBookmark"("userId", "createdAt");

CREATE TABLE IF NOT EXISTS "PlaybookRun" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "playbookKey" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "results" JSONB NOT NULL,
  "summary" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PlaybookRun_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PlaybookRun_userId_createdAt_idx"
  ON "PlaybookRun"("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "PlaybookRun_documentId_createdAt_idx"
  ON "PlaybookRun"("documentId", "createdAt");

CREATE TABLE IF NOT EXISTS "EvidencePack" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EvidencePack_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "EvidencePack_userId_createdAt_idx"
  ON "EvidencePack"("userId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DocumentNote_documentId_fkey') THEN
    ALTER TABLE "DocumentNote"
      ADD CONSTRAINT "DocumentNote_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnswerBookmark_userId_fkey') THEN
    ALTER TABLE "AnswerBookmark"
      ADD CONSTRAINT "AnswerBookmark_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnswerBookmark_documentId_fkey') THEN
    ALTER TABLE "AnswerBookmark"
      ADD CONSTRAINT "AnswerBookmark_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AnswerBookmark_messageId_fkey') THEN
    ALTER TABLE "AnswerBookmark"
      ADD CONSTRAINT "AnswerBookmark_messageId_fkey"
      FOREIGN KEY ("messageId") REFERENCES "ChatMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PlaybookRun_userId_fkey') THEN
    ALTER TABLE "PlaybookRun"
      ADD CONSTRAINT "PlaybookRun_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PlaybookRun_documentId_fkey') THEN
    ALTER TABLE "PlaybookRun"
      ADD CONSTRAINT "PlaybookRun_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'EvidencePack_userId_fkey') THEN
    ALTER TABLE "EvidencePack"
      ADD CONSTRAINT "EvidencePack_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'EvidencePack_documentId_fkey') THEN
    ALTER TABLE "EvidencePack"
      ADD CONSTRAINT "EvidencePack_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS "Document_userId_isFavorite_idx"
  ON "Document"("userId", "isFavorite");

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  5,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — tags, favorites, glossary, sensitivity, notes, bookmarks, playbooks, evidence packs'
);

COMMIT;
