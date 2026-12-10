-- 00002 — Initial DocuMind application schema (users, documents, chunks, chat)
-- Author: ameenpa05@gmail.com
-- Reason: Lock app tables to versioned SQL (replaces ad-hoc Prisma migrate as deploy source of truth)
-- Idempotent enough to adopt DBs that already received the Prisma init migration.

CALL "CheckSchemaVersion"(2);

START TRANSACTION;

CREATE EXTENSION IF NOT EXISTS vector;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DocumentStatus') THEN
    CREATE TYPE "DocumentStatus" AS ENUM ('PROCESSING', 'READY', 'FAILED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MessageRole') THEN
    CREATE TYPE "MessageRole" AS ENUM ('user', 'assistant');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "User" (
  "id"           TEXT NOT NULL,
  "email"        TEXT NOT NULL,
  "name"         TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Document" (
  "id"           TEXT NOT NULL,
  "userId"       TEXT NOT NULL,
  "title"        TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "fileName"     TEXT NOT NULL,
  "mimeType"     TEXT NOT NULL DEFAULT 'application/pdf',
  "fileSize"     INTEGER NOT NULL,
  "pageCount"    INTEGER,
  "status"       "DocumentStatus" NOT NULL DEFAULT 'PROCESSING',
  "errorMessage" TEXT,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "DocumentChunk" (
  "id"         TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "content"    TEXT NOT NULL,
  "chunkIndex" INTEGER NOT NULL,
  "pageNumber" INTEGER,
  "tokenCount" INTEGER,
  "embedding"  vector(1536),
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DocumentChunk_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ChatMessage" (
  "id"         TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "role"       "MessageRole" NOT NULL,
  "content"    TEXT NOT NULL,
  "citations"  JSONB,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
CREATE INDEX IF NOT EXISTS "Document_userId_createdAt_idx" ON "Document"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "DocumentChunk_documentId_chunkIndex_idx" ON "DocumentChunk"("documentId", "chunkIndex");
CREATE INDEX IF NOT EXISTS "ChatMessage_documentId_createdAt_idx" ON "ChatMessage"("documentId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Document_userId_fkey'
  ) THEN
    ALTER TABLE "Document"
      ADD CONSTRAINT "Document_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'DocumentChunk_documentId_fkey'
  ) THEN
    ALTER TABLE "DocumentChunk"
      ADD CONSTRAINT "DocumentChunk_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ChatMessage_documentId_fkey'
  ) THEN
    ALTER TABLE "ChatMessage"
      ADD CONSTRAINT "ChatMessage_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  2,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — initial app schema (User/Document/DocumentChunk/ChatMessage + pgvector)'
);

COMMIT;
