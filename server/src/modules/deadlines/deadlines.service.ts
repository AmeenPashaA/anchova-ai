import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";

export type DeadlineItem = {
  documentId: string;
  documentTitle: string;
  label: string;
  dateHint?: string;
};

export async function listDeadlines(userId: string): Promise<DeadlineItem[]> {
  try {
    const docs = await prisma.document.findMany({
      where: { userId, status: "READY" },
      select: { id: true, title: true, structuredInsights: true },
      orderBy: { updatedAt: "desc" },
    });

    const items: DeadlineItem[] = [];
    for (const doc of docs) {
      const insights = doc.structuredInsights as
        | { deadlines?: Array<{ label?: string; dateHint?: string }> }
        | null;
      const deadlines = Array.isArray(insights?.deadlines) ? insights!.deadlines! : [];
      for (const d of deadlines) {
        if (!d?.label) continue;
        items.push({
          documentId: doc.id,
          documentTitle: doc.title,
          label: d.label,
          dateHint: d.dateHint,
        });
      }
    }
    return items;
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("listDeadlines failed", err);
    throw new AppError("Unable to load deadline radar", 500);
  }
}
