import { z } from "zod";

const sectionSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.enum(["hero", "splitLeft", "splitRight", "body", "cta"]),
  headline: z.string().max(160),
  body: z.string().max(4000),
  imageUrl: z.string().max(500).nullable().optional(),
  imagePrompt: z.string().max(500).nullable().optional(),
  citationExcerpts: z.array(z.string().max(280)).max(8).optional(),
});

export const createCampaignSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1).max(160),
    subject: z.string().trim().max(160).optional(),
    prompt: z.string().trim().max(2000).optional(),
    layoutKey: z.enum(["stacked", "leftImage", "rightImage", "mixed"]).optional(),
    documentId: z.string().cuid().optional().nullable(),
    brandKitId: z.string().cuid().optional().nullable(),
  }),
});

export const updateCampaignSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z
    .object({
      title: z.string().trim().min(1).max(160).optional(),
      subject: z.string().trim().max(160).optional(),
      prompt: z.string().trim().max(2000).optional(),
      layoutKey: z.enum(["stacked", "leftImage", "rightImage", "mixed"]).optional(),
      documentId: z.string().cuid().nullable().optional(),
      brandKitId: z.string().cuid().nullable().optional(),
      sections: z.array(sectionSchema).max(12).optional(),
      status: z.enum(["DRAFT", "READY", "SENT"]).optional(),
    })
    .refine((b) => Object.keys(b).length > 0, { message: "Provide at least one field" }),
});

export const campaignIdSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
});

export const composeCampaignSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({
    prompt: z.string().trim().min(1).max(2000).optional(),
    layoutKey: z.enum(["stacked", "leftImage", "rightImage", "mixed"]).optional(),
    documentId: z.string().cuid().optional(),
  }),
});

export const generateImageSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({
    sectionId: z.string().min(1).max(64),
    prompt: z.string().trim().min(1).max(500).optional(),
  }),
});

export const sendCampaignSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({
    recipientIds: z.array(z.string().cuid()).max(500).optional(),
  }),
});
