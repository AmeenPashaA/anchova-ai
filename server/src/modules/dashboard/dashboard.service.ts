import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { logger } from "../../utils/logger.js";

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export async function getDashboard(userId: string) {
  try {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - 6);

    const [
      documents,
      bookmarks,
      playbookRuns,
      evidencePacks,
      compares,
      activity,
      collections,
      campaigns,
      weekActivity,
      groundedAnswers,
    ] = await Promise.all([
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
      prisma.campaign.count({ where: { userId } }),
      prisma.activityEvent.findMany({
        where: { userId, createdAt: { gte: since } },
        select: { createdAt: true, type: true },
      }),
      prisma.chatMessage.findMany({
        where: {
          role: "assistant",
          document: { userId },
        },
        select: { grounded: true, confidenceScore: true },
        take: 200,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const byStatus = {
      READY: documents.filter((d) => d.status === "READY").length,
      PROCESSING: documents.filter((d) => d.status === "PROCESSING").length,
      FAILED: documents.filter((d) => d.status === "FAILED").length,
    };

    const healthScores = documents
      .map((d) => d.healthScore)
      .filter((n): n is number => typeof n === "number");
    const avgHealth =
      healthScores.length > 0
        ? healthScores.reduce((a, b) => a + b, 0) / healthScores.length
        : null;

    const days: Array<{ date: string; label: string; count: number }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = dayKey(d);
      days.push({
        date: key,
        label: d.toLocaleDateString(undefined, { weekday: "short" }),
        count: weekActivity.filter((e) => dayKey(e.createdAt) === key).length,
      });
    }

    const groundedCount = groundedAnswers.filter((m) => m.grounded).length;
    const avgConfidence =
      groundedAnswers.length > 0
        ? groundedAnswers.reduce((a, m) => a + (m.confidenceScore ?? 0), 0) /
          groundedAnswers.length
        : null;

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
        campaigns,
        messages: documents.reduce((n, d) => n + d._count.messages, 0),
        chunks: documents.reduce((n, d) => n + d._count.chunks, 0),
        avgHealth,
        groundedRate:
          groundedAnswers.length > 0 ? groundedCount / groundedAnswers.length : null,
        avgConfidence,
        answersSampled: groundedAnswers.length,
      },
      readiness: [
        { key: "READY", label: "Ready", value: byStatus.READY, tone: "tide" as const },
        {
          key: "PROCESSING",
          label: "Processing",
          value: byStatus.PROCESSING,
          tone: "ember" as const,
        },
        { key: "FAILED", label: "Failed", value: byStatus.FAILED, tone: "danger" as const },
      ],
      activitySeries: days,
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
    logger.error("getDashboard failed", err);
    throw new AppError("Unable to load dashboard", 500);
  }
}
