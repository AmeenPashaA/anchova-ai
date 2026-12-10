-- 00007 — Grounded Campaigns: brand kit, recipients, campaigns, send logs
-- Author: ameenpa05@gmail.com

CALL "CheckSchemaVersion"(7);

START TRANSACTION;

CREATE TABLE IF NOT EXISTS "BrandKit" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "brandName" TEXT NOT NULL,
  "tagline" TEXT,
  "logoUrl" TEXT,
  "primaryColor" TEXT NOT NULL DEFAULT '#0F766E',
  "accentColor" TEXT NOT NULL DEFAULT '#EA580C',
  "footerHtml" TEXT,
  "replyTo" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BrandKit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BrandKit_userId_key" ON "BrandKit"("userId");

CREATE TABLE IF NOT EXISTS "CampaignRecipient" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT,
  "tags" JSONB NOT NULL DEFAULT '[]',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CampaignRecipient_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CampaignRecipient_userId_email_key"
  ON "CampaignRecipient"("userId", "email");
CREATE INDEX IF NOT EXISTS "CampaignRecipient_userId_createdAt_idx"
  ON "CampaignRecipient"("userId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CampaignStatus') THEN
    CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'READY', 'SENT');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "Campaign" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "brandKitId" TEXT,
  "documentId" TEXT,
  "title" TEXT NOT NULL,
  "subject" TEXT NOT NULL DEFAULT '',
  "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
  "prompt" TEXT NOT NULL DEFAULT '',
  "layoutKey" TEXT NOT NULL DEFAULT 'mixed',
  "sections" JSONB NOT NULL DEFAULT '[]',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Campaign_userId_createdAt_idx"
  ON "Campaign"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "Campaign_userId_status_idx"
  ON "Campaign"("userId", "status");

CREATE TABLE IF NOT EXISTS "CampaignSendLog" (
  "id" TEXT NOT NULL,
  "campaignId" TEXT NOT NULL,
  "recipientEmail" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "providerMessageId" TEXT,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CampaignSendLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CampaignSendLog_campaignId_createdAt_idx"
  ON "CampaignSendLog"("campaignId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BrandKit_userId_fkey') THEN
    ALTER TABLE "BrandKit"
      ADD CONSTRAINT "BrandKit_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CampaignRecipient_userId_fkey') THEN
    ALTER TABLE "CampaignRecipient"
      ADD CONSTRAINT "CampaignRecipient_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Campaign_userId_fkey') THEN
    ALTER TABLE "Campaign"
      ADD CONSTRAINT "Campaign_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Campaign_brandKitId_fkey') THEN
    ALTER TABLE "Campaign"
      ADD CONSTRAINT "Campaign_brandKitId_fkey"
      FOREIGN KEY ("brandKitId") REFERENCES "BrandKit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Campaign_documentId_fkey') THEN
    ALTER TABLE "Campaign"
      ADD CONSTRAINT "Campaign_documentId_fkey"
      FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CampaignSendLog_campaignId_fkey') THEN
    ALTER TABLE "CampaignSendLog"
      ADD CONSTRAINT "CampaignSendLog_campaignId_fkey"
      FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

INSERT INTO "SchemaVersion" (version, author, reason)
VALUES (
  7,
  'ameenpa05@gmail.com',
  'https://github.com/AmeenPashaA/documind-ai — grounded campaigns brand kit, recipients, compose, send logs'
);

COMMIT;
