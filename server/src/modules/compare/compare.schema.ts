import { z } from "zod";

export const compareSchema = z.object({
  body: z.object({
    documentAId: z.string().cuid(),
    documentBId: z.string().cuid(),
    question: z.string().trim().min(3).max(2000),
    strictMode: z.boolean().optional().default(true),
  }),
});
