import { prisma } from "../../config/prisma.js";

export async function getBrandKit(userId: string) {
  return prisma.brandKit.findUnique({ where: { userId } });
}

export async function upsertBrandKit(
  userId: string,
  input: {
    brandName: string;
    tagline?: string | null;
    logoUrl?: string | null;
    primaryColor?: string;
    accentColor?: string;
    footerHtml?: string | null;
    replyTo?: string | null;
  },
) {
  const replyTo = input.replyTo === "" ? null : input.replyTo;
  return prisma.brandKit.upsert({
    where: { userId },
    create: {
      userId,
      brandName: input.brandName,
      tagline: input.tagline ?? null,
      logoUrl: input.logoUrl ?? null,
      primaryColor: input.primaryColor || "#0F766E",
      accentColor: input.accentColor || "#EA580C",
      footerHtml: input.footerHtml ?? null,
      replyTo,
    },
    update: {
      brandName: input.brandName,
      tagline: input.tagline ?? null,
      logoUrl: input.logoUrl ?? null,
      ...(input.primaryColor ? { primaryColor: input.primaryColor } : {}),
      ...(input.accentColor ? { accentColor: input.accentColor } : {}),
      footerHtml: input.footerHtml ?? null,
      replyTo,
    },
  });
}

export async function setLogoUrl(userId: string, logoUrl: string) {
  const existing = await prisma.brandKit.findUnique({ where: { userId } });
  if (!existing) {
    return prisma.brandKit.create({
      data: {
        userId,
        brandName: "My Brand",
        logoUrl,
      },
    });
  }
  return prisma.brandKit.update({
    where: { userId },
    data: { logoUrl },
  });
}
