import { z } from "zod";

export const runPlaybookSchema = z.object({
  body: z.object({
    documentId: z.string().cuid(),
    playbookKey: z.string().trim().min(2).max(80),
    strictMode: z.boolean().optional(),
  }),
});
