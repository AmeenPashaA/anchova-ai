import { z } from "zod";

export const searchSchema = z.object({
  body: z.object({
    query: z.string().trim().min(2).max(500),
    topK: z.number().int().min(1).max(20).optional(),
    mode: z.enum(["semantic", "keyword"]).optional(),
    collectionId: z.string().cuid().optional(),
  }),
});
