import { z } from "zod";

export const listUsersSchema = z.object({
  query: z.object({
    q: z.string().trim().max(120).optional(),
    plan: z.enum(["BASIC", "PREMIUM"]).optional(),
    role: z.enum(["USER", "ADMIN"]).optional(),
    disabled: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => (v === undefined ? undefined : v === "true")),
    page: z.coerce.number().int().min(1).optional().default(1),
    pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
});

export const userIdParamsSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
});

export const patchUserSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      plan: z.enum(["BASIC", "PREMIUM"]).optional(),
      creditDelta: z.number().int().refine((n) => n !== 0, "creditDelta cannot be 0").optional(),
    })
    .refine((b) => b.name !== undefined || b.plan !== undefined || b.creditDelta !== undefined, {
      message: "Provide name, plan, and/or creditDelta",
    }),
});
