import { prisma } from "../config/prisma.js";
import { logger } from "../utils/logger.js";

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
    logger.error("logActivity failed", err);
  }
}
