import { z } from "zod";

export const upsertBrandKitSchema = z.object({
  body: z.object({
    brandName: z.string().trim().min(1).max(120),
    tagline: z.string().trim().max(240).optional().nullable(),
    logoUrl: z.string().trim().max(500).optional().nullable(),
    primaryColor: z
      .string()
      .trim()
      .regex(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/)
      .optional(),
    accentColor: z
      .string()
      .trim()
      .regex(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/)
      .optional(),
    footerHtml: z.string().trim().max(2000).optional().nullable(),
    replyTo: z.string().trim().email().optional().nullable().or(z.literal("")),
  }),
});
