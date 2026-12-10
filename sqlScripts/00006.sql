-- 00006 — Scale-up workspace: collections, custom playbooks, pins, red flags,
-- activity, lastOpened (hubs/dashboard/keyword search are API aggregations)
-- Author: ameenpa05@gmail.com

CALL "CheckSchemaVersion"(6);

START TRANSACTION;

ALTER TABLE "Document"
  ADD COLUMN IF NOT EXISTS "isPinned" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "lastOpenedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "redFlags" JSONB,
  ADD COLUMN IF NOT EXISTS "healthScore" DOUBLE PRECISION;

CREATE INDEX IF NOT EXISTS "Document_userId_isPinned_idx"
  ON "Document"("userId", "isPinned");

CREATE TABLE IF NOT EXISTS "Collection" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Collection_userId_createdAt_idx"
  ON "Collection"("userId", "createdAt");

CREATE TABLE IF NOT EXISTS "CollectionDocument" (
  "id" TEXT NOT NULL,
  "collectionId" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollectionDocument_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CollectionDocument_collectionId_documentId_key"
  ON "CollectionDocument"("collectionId", "documentId");

CREATE TABLE IF NOT EXISTS "CustomPlaybook" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "questions" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomPlaybook_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustomPlaybook_userId_createdAt_idx"
  ON "CustomPlaybook"("userId", "createdAt");

CREATE TABLE IF NOT EXISTS "ActivityEvent" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "documentId" TEXT,
  "type" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "meta" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ActivityEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ActivityEvent_userId_createdAt_idx"
  ON "ActivityEvent"("userId", "createdAt");

CREATE TABLE IF NOT EXISTS "SavedSearch" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "query" TEXT NOT NULL,
  "mode" TEXT NOT NULL DEFAULT 'semantic',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SavedSearch_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "SavedSearch_userId_createdAt_idx"
  ON "SavedSearch"("userId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Collection_userId_fkey') THEN
    ALTER TABLE "Collection"
      ADD CONSTRAINT "Collection_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CollectionDocument_collectionId_fkey') THEN
    ALTER TABLE "CollectionDocument"
      ADD CONSTRAINT "CollectionDocument_collectionId_fkey"
      FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CollectionDocument_documentId_fkey') THEN
    ALTER TABLE "CollectionDocument"
      ADD CONSTRAINT "CollectionDocument_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomPlaybook_userId_fkey') THEN
    ALTER TABLE "CustomPlaybook"
      ADD CONSTRAINT "CustomPlaybook_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ActivityEvent_userId_fkey') THEN
    ALTER TABLE "ActivityEvent"
      ADD CONSTRAINT "ActivityEvent_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ActivityEvent_documentId_fkey') THEN
    ALTER TABLE "ActivityEvent"
      ADD CONSTRAINT "ActivityEvent_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SavedSearch_userId_fkey') THEN
    ALTER TABLE "SavedSearch"
      ADD CONSTRAINT "SavedSearch_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  6,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — collections, custom playbooks, pins, red flags, activity, saved searches'
);

COMMIT;
