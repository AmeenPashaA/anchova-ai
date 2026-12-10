import { z } from "zod";

export const createCustomPlaybookSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().max(500).optional(),
    questions: z.array(z.string().trim().min(3).max(500)).min(1).max(20),
  }),
});

export const customPlaybookIdSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
});

export const runCustomPlaybookSchema = z.object({
  params: z.object({ id: z.string().cuid() }),
  body: z.object({
    documentId: z.string().cuid(),
    strictMode: z.boolean().optional(),
  }),
});
