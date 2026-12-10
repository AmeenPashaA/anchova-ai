import { z } from "zod";

export const documentIdSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
});

export const updateDocumentMetaSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
  body: z
    .object({
      tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
      isFavorite: z.boolean().optional(),
      isPinned: z.boolean().optional(),
      title: z.string().trim().min(1).max(200).optional(),
    })
    .refine(
      (b) =>
        b.tags !== undefined ||
        b.isFavorite !== undefined ||
        b.isPinned !== undefined ||
        b.title !== undefined,
      { message: "Provide tags, isFavorite, isPinned, and/or title" },
    ),
});

export const bulkUpdateSchema = z.object({
  body: z.object({
    documentIds: z.array(z.string().cuid()).min(1).max(50),
    isFavorite: z.boolean().optional(),
    isPinned: z.boolean().optional(),
    addTag: z.string().trim().min(1).max(40).optional(),
  }),
});

export const bulkDeleteSchema = z.object({
  body: z.object({
    documentIds: z.array(z.string().cuid()).min(1).max(50),
  }),
});
