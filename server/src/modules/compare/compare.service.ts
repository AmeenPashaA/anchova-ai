import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { compareDocumentsAnswer } from "../../services/rag.service.js";
import { logger } from "../../utils/logger.js";
import { withCredits } from "../billing/credits.service.js";

async function getOwnedReady(documentId: string, userId: string) {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, userId },
    select: { id: true, title: true, status: true, errorMessage: true },
  });
  if (!doc) throw new AppError("Document not found", 404);
  if (doc.status !== "READY") {
    throw new AppError(`Document “${doc.title}” must be READY to compare`, 409);
  }
  return doc;
}

export async function listCompares(userId: string) {
  return prisma.compareExchange.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      documentA: { select: { id: true, title: true } },
      documentB: { select: { id: true, title: true } },
    },
  });
}

export async function compareDocuments(
  userId: string,
  input: {
    documentAId: string;
    documentBId: string;
    question: string;
    strictMode: boolean;
  },
) {
  if (input.documentAId === input.documentBId) {
    throw new AppError("Choose two different documents to compare", 400);
  }

  const [documentA, documentB] = await Promise.all([
    getOwnedReady(input.documentAId, userId),
    getOwnedReady(input.documentBId, userId),
  ]);

  try {
    const { result: exchange } = await withCredits(
      userId,
      "compare",
      { documentAId: documentA.id, documentBId: documentB.id },
      async () => {
        const result = await compareDocumentsAnswer({
          documentA,
          documentB,
          question: input.question,
          strictMode: input.strictMode,
        });

        return prisma.compareExchange.create({
          data: {
            userId,
            documentAId: documentA.id,
            documentBId: documentB.id,
            question: input.question,
            answer: result.answer,
            citations: result.citations as object[],
            confidenceScore: result.confidenceScore,
            grounded: result.grounded,
            retrievalMeta: result.retrievalMeta as object,
          },
          include: {
            documentA: { select: { id: true, title: true } },
            documentB: { select: { id: true, title: true } },
          },
        });
      },
    );

    return exchange;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("compareDocuments failed", err);
    throw new AppError("Unable to compare documents right now", 502);
  }
}
