import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { logActivity } from "../../services/activity.service.js";
import {
  composeCampaignSections,
  type CampaignSection,
} from "../../services/campaign-compose.service.js";
import { generateCampaignImage } from "../../services/campaign-image.service.js";
import {
  deliverCampaignEmail,
  hasLiveEmailProvider,
} from "../../services/campaign-email.service.js";
import { renderCampaignHtml } from "./campaign-html.js";
import { withCredits } from "../billing/credits.service.js";

function asSections(value: unknown): CampaignSection[] {
  if (!Array.isArray(value)) return [];
  return value as CampaignSection[];
}

async function getOwnedCampaign(userId: string, id: string) {
  const campaign = await prisma.campaign.findFirst({
    where: { id, userId },
    include: {
      brandKit: true,
      document: { select: { id: true, title: true, status: true } },
      sendLogs: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!campaign) throw new AppError("Campaign not found", 404);
  return campaign;
}

export async function listCampaigns(userId: string) {
  return prisma.campaign.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: {
      document: { select: { id: true, title: true, status: true } },
      brandKit: { select: { id: true, brandName: true, logoUrl: true } },
      _count: { select: { sendLogs: true } },
    },
  });
}

export async function getCampaign(userId: string, id: string) {
  return getOwnedCampaign(userId, id);
}

export async function createCampaign(
  userId: string,
  input: {
    title: string;
    subject?: string;
    prompt?: string;
    layoutKey?: string;
    documentId?: string | null;
    brandKitId?: string | null;
  },
) {
  if (input.documentId) {
    const doc = await prisma.document.findFirst({
      where: { id: input.documentId, userId },
      select: { id: true },
    });
    if (!doc) throw new AppError("Document not found", 404);
  }

  let brandKitId = input.brandKitId ?? null;
  if (!brandKitId) {
    const kit = await prisma.brandKit.findUnique({ where: { userId } });
    brandKitId = kit?.id ?? null;
  } else {
    const kit = await prisma.brandKit.findFirst({ where: { id: brandKitId, userId } });
    if (!kit) throw new AppError("Brand kit not found", 404);
  }

  const campaign = await prisma.campaign.create({
    data: {
      userId,
      title: input.title,
      subject: input.subject || "",
      prompt: input.prompt || "",
      layoutKey: input.layoutKey || "mixed",
      documentId: input.documentId || null,
      brandKitId,
      sections: [],
    },
    include: {
      document: { select: { id: true, title: true, status: true } },
      brandKit: true,
    },
  });

  await logActivity({
    userId,
    documentId: campaign.documentId || undefined,
    type: "campaign_created",
    summary: `Created campaign “${campaign.title}”`,
  });

  return campaign;
}

export async function updateCampaign(
  userId: string,
  id: string,
  input: {
    title?: string;
    subject?: string;
    prompt?: string;
    layoutKey?: string;
    documentId?: string | null;
    brandKitId?: string | null;
    sections?: CampaignSection[];
    status?: "DRAFT" | "READY" | "SENT";
  },
) {
  await getOwnedCampaign(userId, id);

  if (input.documentId) {
    const doc = await prisma.document.findFirst({
      where: { id: input.documentId, userId },
      select: { id: true },
    });
    if (!doc) throw new AppError("Document not found", 404);
  }
  if (input.brandKitId) {
    const kit = await prisma.brandKit.findFirst({ where: { id: input.brandKitId, userId } });
    if (!kit) throw new AppError("Brand kit not found", 404);
  }

  return prisma.campaign.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.subject !== undefined ? { subject: input.subject } : {}),
      ...(input.prompt !== undefined ? { prompt: input.prompt } : {}),
      ...(input.layoutKey !== undefined ? { layoutKey: input.layoutKey } : {}),
      ...(input.documentId !== undefined ? { documentId: input.documentId } : {}),
      ...(input.brandKitId !== undefined ? { brandKitId: input.brandKitId } : {}),
      ...(input.sections !== undefined ? { sections: input.sections } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: {
      document: { select: { id: true, title: true, status: true } },
      brandKit: true,
      sendLogs: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
}

export async function deleteCampaign(userId: string, id: string) {
  await getOwnedCampaign(userId, id);
  await prisma.campaign.delete({ where: { id } });
}

export async function composeCampaign(
  userId: string,
  id: string,
  input: { prompt?: string; layoutKey?: string; documentId?: string },
) {
  const campaign = await getOwnedCampaign(userId, id);
  const documentId = input.documentId || campaign.documentId;
  if (!documentId) throw new AppError("Select a READY document before composing", 400);

  const doc = await prisma.document.findFirst({
    where: { id: documentId, userId },
    select: { id: true, status: true, title: true },
  });
  if (!doc) throw new AppError("Document not found", 404);
  if (doc.status !== "READY") throw new AppError("Document must be READY", 409);

  const prompt = (input.prompt || campaign.prompt || "").trim();
  if (!prompt) throw new AppError("Campaign prompt is required", 400);
  const layoutKey = input.layoutKey || campaign.layoutKey || "mixed";

  const { result } = await withCredits(
    userId,
    "campaign_compose",
    { campaignId: id, documentId: doc.id },
    async () => {
      const composed = await composeCampaignSections({
        documentId: doc.id,
        prompt,
        layoutKey,
        brandName: campaign.brandKit?.brandName,
      });

      const updated = await prisma.campaign.update({
        where: { id },
        data: {
          documentId: doc.id,
          prompt,
          layoutKey,
          subject: composed.subject || campaign.subject || campaign.title,
          sections: composed.sections,
          status: "READY",
        },
        include: {
          document: { select: { id: true, title: true, status: true } },
          brandKit: true,
          sendLogs: { orderBy: { createdAt: "desc" }, take: 20 },
        },
      });

      await logActivity({
        userId,
        documentId: doc.id,
        type: "campaign_composed",
        summary: `Composed campaign “${updated.title}” from ${doc.title}`,
        meta: { grounded: composed.grounded },
      });

      return { campaign: updated, grounded: composed.grounded };
    },
  );

  return result;
}

export async function generateSectionImage(
  userId: string,
  id: string,
  input: { sectionId: string; prompt?: string },
) {
  const campaign = await getOwnedCampaign(userId, id);
  const sections = asSections(campaign.sections);
  const idx = sections.findIndex((s) => s.id === input.sectionId);
  if (idx < 0) throw new AppError("Section not found", 404);

  const prompt =
    input.prompt ||
    sections[idx].imagePrompt ||
    `${sections[idx].headline}: ${sections[idx].body}`.slice(0, 400);

  const { result } = await withCredits(
    userId,
    "campaign_image",
    { campaignId: id, sectionId: input.sectionId },
    async () => {
      const image = await generateCampaignImage({
        prompt,
        primaryColor: campaign.brandKit?.primaryColor,
        accentColor: campaign.brandKit?.accentColor,
      });

      sections[idx] = {
        ...sections[idx],
        imagePrompt: prompt,
        imageUrl: image.url,
      };

      const updated = await prisma.campaign.update({
        where: { id },
        data: { sections },
        include: {
          document: { select: { id: true, title: true, status: true } },
          brandKit: true,
          sendLogs: { orderBy: { createdAt: "desc" }, take: 20 },
        },
      });

      return { campaign: updated, placeholder: image.placeholder, imageUrl: image.url };
    },
  );

  return result;
}

export async function previewCampaign(userId: string, id: string) {
  const campaign = await getOwnedCampaign(userId, id);
  const brand = campaign.brandKit || {
    brandName: "DocuMind",
    tagline: "Private document intelligence",
    logoUrl: null,
    primaryColor: "#0F766E",
    accentColor: "#EA580C",
    footerHtml: null,
  };

  const html = renderCampaignHtml({
    subject: campaign.subject || campaign.title,
    sections: asSections(campaign.sections),
    brand,
    assetBase: `http://localhost:${env.PORT}`,
  });

  return { html, subject: campaign.subject || campaign.title, liveEmail: hasLiveEmailProvider() };
}

export async function sendCampaign(
  userId: string,
  id: string,
  input: { recipientIds?: string[] },
) {
  const campaign = await getOwnedCampaign(userId, id);
  const sections = asSections(campaign.sections);
  if (!sections.length) throw new AppError("Compose the campaign before sending", 400);
  if (!(campaign.subject || "").trim()) throw new AppError("Subject is required", 400);

  const recipients = await prisma.campaignRecipient.findMany({
    where: {
      userId,
      ...(input.recipientIds?.length ? { id: { in: input.recipientIds } } : {}),
    },
    orderBy: { createdAt: "asc" },
  });
  if (!recipients.length) throw new AppError("Add at least one recipient", 400);

  const preview = await previewCampaign(userId, id);
  const replyTo = campaign.brandKit?.replyTo;

  const results = [];
  for (const recipient of recipients) {
    const delivery = await deliverCampaignEmail({
      to: recipient.email,
      subject: preview.subject,
      html: preview.html,
      replyTo,
    });
    const log = await prisma.campaignSendLog.create({
      data: {
        campaignId: campaign.id,
        recipientEmail: recipient.email,
        status: delivery.status,
        providerMessageId: delivery.providerMessageId,
        error: delivery.error,
      },
    });
    results.push(log);
  }

  const updated = await prisma.campaign.update({
    where: { id },
    data: { status: "SENT" },
    include: {
      document: { select: { id: true, title: true, status: true } },
      brandKit: true,
      sendLogs: { orderBy: { createdAt: "desc" }, take: 40 },
    },
  });

  await logActivity({
    userId,
    documentId: campaign.documentId || undefined,
    type: "campaign_sent",
    summary: `Sent/logged campaign “${campaign.title}” to ${recipients.length} recipient(s)`,
    meta: { liveEmail: hasLiveEmailProvider(), count: recipients.length },
  });

  return {
    campaign: updated,
    results,
    mode: hasLiveEmailProvider() ? "live" : "logged",
  };
}
