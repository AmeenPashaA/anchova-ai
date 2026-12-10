import { prisma } from "../config/prisma.js";

export async function logActivity(input: {
  userId: string;
  documentId?: string | null;
  type: string;
  summary: string;
  meta?: object;
}) {
  try {
    await prisma.activityEvent.create({
      data: {
        userId: input.userId,
        documentId: input.documentId || null,
        type: input.type,
        summary: input.summary,
        meta: input.meta,
      },
    });
  } catch (err) {
    console.error("logActivity failed", err);
  }
}
