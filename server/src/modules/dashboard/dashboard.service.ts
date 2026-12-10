import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";

export async function getDashboard(userId: string) {
  try {
    const [documents, bookmarks, playbookRuns, evidencePacks, compares, activity, collections] =
      await Promise.all([
        prisma.document.findMany({
          where: { userId },
          select: {
            id: true,
            title: true,
            status: true,
            isFavorite: true,
            isPinned: true,
            lastOpenedAt: true,
            healthScore: true,
            createdAt: true,
            updatedAt: true,
            _count: { select: { messages: true, chunks: true } },
          },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.answerBookmark.count({ where: { userId } }),
        prisma.playbookRun.count({ where: { userId } }),
        prisma.evidencePack.count({ where: { userId } }),
        prisma.compareExchange.count({ where: { userId } }),
        prisma.activityEvent.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 8,
          include: { document: { select: { id: true, title: true } } },
        }),
        prisma.collection.count({ where: { userId } }),
      ]);

    const byStatus = {
      READY: documents.filter((d) => d.status === "READY").length,
      PROCESSING: documents.filter((d) => d.status === "PROCESSING").length,
      FAILED: documents.filter((d) => d.status === "FAILED").length,
    };

    return {
      stats: {
        documents: documents.length,
        ready: byStatus.READY,
        processing: byStatus.PROCESSING,
        failed: byStatus.FAILED,
        favorites: documents.filter((d) => d.isFavorite).length,
        pinned: documents.filter((d) => d.isPinned).length,
        bookmarks,
        playbookRuns,
        evidencePacks,
        compares,
        collections,
      },
      pinned: documents.filter((d) => d.isPinned).slice(0, 6),
      recent: documents.slice(0, 8),
      recentlyOpened: [...documents]
        .filter((d) => d.lastOpenedAt)
        .sort((a, b) => Number(b.lastOpenedAt) - Number(a.lastOpenedAt))
        .slice(0, 6),
      activity,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("getDashboard failed", err);
    throw new AppError("Unable to load dashboard", 500);
  }
}
