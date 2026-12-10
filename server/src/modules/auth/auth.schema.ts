import { z } from "zod";
import { getPasswordIssues, PASSWORD_RULES } from "../../utils/password.js";

const passwordSchema = z.string().superRefine((value, ctx) => {
  const issues = getPasswordIssues(value);
  if (issues.length === 0) return;
  for (const issue of issues) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: issue });
  }
});

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().trim().email("Enter a valid email").toLowerCase(),
    password: passwordSchema,
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email("Enter a valid email").toLowerCase(),
    password: z.string().min(1, "Password is required").max(PASSWORD_RULES.maxLength),
  }),
});

export const updateProfileSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
      currentPassword: z.string().max(PASSWORD_RULES.maxLength).optional(),
      newPassword: passwordSchema.optional(),
    })
    .superRefine((body, ctx) => {
      if (body.newPassword && !body.currentPassword) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["currentPassword"],
          message: "Current password is required to set a new password",
        });
      }
    }),
});
