import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { logger } from "../../utils/logger.js";

type InsightDoc = {
  id: string;
  title: string;
  structuredInsights: unknown;
  redFlags: unknown;
};

function asInsights(raw: unknown) {
  if (!raw || typeof raw !== "object") {
    return { parties: [] as string[], obligations: [] as string[], risks: [] as string[], deadlines: [] as Array<{ label: string; dateHint?: string }> };
  }
  const obj = raw as Record<string, unknown>;
  return {
    parties: Array.isArray(obj.parties) ? obj.parties.filter((p): p is string => typeof p === "string") : [],
    obligations: Array.isArray(obj.obligations)
      ? obj.obligations.filter((p): p is string => typeof p === "string")
      : [],
    risks: Array.isArray(obj.risks) ? obj.risks.filter((p): p is string => typeof p === "string") : [],
    deadlines: Array.isArray(obj.deadlines)
      ? (obj.deadlines as Array<{ label?: string; dateHint?: string }>).filter((d) => typeof d?.label === "string")
      : [],
  };
}

export async function getIntelligenceHub(userId: string) {
  try {
    const docs = (await prisma.document.findMany({
      where: { userId, status: "READY" },
      select: { id: true, title: true, structuredInsights: true, redFlags: true },
      orderBy: { updatedAt: "desc" },
    })) as InsightDoc[];

    const parties: Array<{ name: string; documentId: string; documentTitle: string }> = [];
    const obligations: Array<{ text: string; documentId: string; documentTitle: string }> = [];
    const risks: Array<{ text: string; documentId: string; documentTitle: string }> = [];
    const deadlines: Array<{
      label: string;
      dateHint?: string;
      documentId: string;
      documentTitle: string;
    }> = [];
    const redFlags: Array<{
      severity: string;
      title: string;
      detail: string;
      documentId: string;
      documentTitle: string;
    }> = [];

    for (const doc of docs) {
      const insights = asInsights(doc.structuredInsights);
      for (const name of insights.parties) {
        parties.push({ name, documentId: doc.id, documentTitle: doc.title });
      }
      for (const text of insights.obligations) {
        obligations.push({ text, documentId: doc.id, documentTitle: doc.title });
      }
      for (const text of insights.risks) {
        risks.push({ text, documentId: doc.id, documentTitle: doc.title });
      }
      for (const d of insights.deadlines) {
        deadlines.push({
          label: d.label!,
          dateHint: d.dateHint,
          documentId: doc.id,
          documentTitle: doc.title,
        });
      }
      const flags = Array.isArray(doc.redFlags) ? doc.redFlags : [];
      for (const f of flags as Array<{ severity?: string; title?: string; detail?: string }>) {
        if (!f?.title || !f?.detail) continue;
        redFlags.push({
          severity: f.severity || "medium",
          title: f.title,
          detail: f.detail,
          documentId: doc.id,
          documentTitle: doc.title,
        });
      }
    }

    return { parties, obligations, risks, deadlines, redFlags };
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("getIntelligenceHub failed", err);
    throw new AppError("Unable to load intelligence hub", 500);
  }
}
