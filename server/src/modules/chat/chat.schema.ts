import { z } from "zod";

export const chatSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
  body: z.object({
    question: z.string().trim().min(3).max(2000),
  }),
});

export const chatHistorySchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
});
