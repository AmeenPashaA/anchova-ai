import { z } from "zod";

export const createCollectionSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
  }),
});

export const collectionIdSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
});

export const collectionDocSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({ documentId: z.string().cuid() }),
});
