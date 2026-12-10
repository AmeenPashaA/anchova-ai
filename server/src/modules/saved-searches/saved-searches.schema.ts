import { z } from "zod";

export const createSavedSearchSchema = z.object({
  body: z.object({
    query: z.string().trim().min(2).max(500),
    mode: z.enum(["semantic", "keyword"]).default("semantic"),
  }),
});

export const savedSearchIdSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
});
