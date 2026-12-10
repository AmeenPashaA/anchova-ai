import { z } from "zod";

export const createCollectionSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
  }),
});

export const updateCollectionSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z
    .object({
      name: z.string().trim().min(1).max(120).optional(),
      description: z.string().trim().max(500).nullable().optional(),
    })
    .refine((body) => body.name !== undefined || body.description !== undefined, {
      message: "Provide name and/or description",
    }),
});

export const collectionIdSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
});

export const collectionDocSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({ documentId: z.string().cuid() }),
});
