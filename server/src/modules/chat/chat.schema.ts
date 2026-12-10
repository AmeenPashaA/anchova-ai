import { z } from "zod";

export const chatSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
  body: z.object({
    question: z.string().trim().min(3).max(2000),
    strictMode: z.boolean().optional(),
  }),
});

export const chatHistorySchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
});

export const feedbackSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
    messageId: z.string().cuid(),
  }),
  body: z.object({
    feedback: z.enum(["helpful", "not_helpful"]),
  }),
});

export const regenerateSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
    messageId: z.string().cuid(),
  }),
  body: z.object({
    strictMode: z.boolean().optional(),
  }),
});
