import { z } from "zod";

export const createRecipientSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(320),
    name: z.string().trim().max(120).optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  }),
});

export const bulkRecipientsSchema = z.object({
  body: z.object({
    csv: z.string().min(1).max(500_000),
  }),
});

export const recipientIdSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
});

export const bulkDeleteRecipientsSchema = z.object({
  body: z.object({
    ids: z.array(z.string().cuid()).min(1).max(500),
  }),
});
