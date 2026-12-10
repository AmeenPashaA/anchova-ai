import { z } from "zod";

export const documentIdSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
});
