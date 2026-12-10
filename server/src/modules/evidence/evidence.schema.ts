import { z } from "zod";

export const createEvidenceSchema = z.object({
  body: z.object({
    documentId: z.string().cuid(),
    title: z.string().trim().min(2).max(160).optional(),
    messageIds: z.array(z.string().cuid()).min(1).max(40).optional(),
  }),
});

export const evidenceIdSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
});
