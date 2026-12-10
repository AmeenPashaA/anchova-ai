import { z } from "zod";

export const createBookmarkSchema = z.object({
  body: z.object({
    documentId: z.string().cuid(),
    messageId: z.string().cuid(),
    label: z.string().trim().max(120).optional(),
  }),
});

export const bookmarkIdSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
});
