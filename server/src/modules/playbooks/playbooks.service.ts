import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { answerQuestion } from "../../services/rag.service.js";
import { getPlaybook, PLAYBOOKS } from "../../services/playbooks.catalog.js";
import { logger } from "../../utils/logger.js";
import { withCredits } from "../billing/credits.service.js";

export function listPlaybookCatalog() {
  return PLAYBOOKS;
}

export async function listRuns(userId: string) {
  return prisma.playbookRun.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { document: { select: { id: true, title: true } } },
  });
}

export async function runPlaybook(
  userId: string,
  input: { documentId: string; playbookKey: string; strictMode?: boolean },
) {
  const playbook = getPlaybook(input.playbookKey);
  if (!playbook) throw new AppError("Unknown playbook", 404);

  const doc = await prisma.document.findFirst({
    where: { id: input.documentId, userId },
    select: { id: true, title: true, status: true },
  });
  if (!doc) throw new AppError("Document not found", 404);
  if (doc.status !== "READY") {
    throw new AppError("Document must be READY before running a playbook", 409);
  }

  const strictMode = input.strictMode ?? env.RAG_STRICT_DEFAULT;

  try {
    const { result: run } = await withCredits(
      userId,
      "playbook_run",
      { documentId: doc.id, playbookKey: playbook.key },
      async () => {
        const results = [];
        for (const question of playbook.questions) {
          const answer = await answerQuestion(doc.id, question, strictMode);
          results.push({
            question,
            answer: answer.answer,
            citations: answer.citations,
            confidenceScore: answer.confidenceScore,
            grounded: answer.grounded,
          });
        }

        const groundedCount = results.filter((r) => r.grounded).length;
        const avgConfidence =
          results.reduce((s, r) => s + (r.confidenceScore || 0), 0) / Math.max(results.length, 1);

        const summary = `${playbook.title} on “${doc.title}”: ${groundedCount}/${results.length} grounded answers · avg confidence ${Math.round(avgConfidence * 100)}%.`;

        return prisma.playbookRun.create({
          data: {
            userId,
            documentId: doc.id,
            playbookKey: playbook.key,
            title: playbook.title,
            results,
            summary,
          },
          include: { document: { select: { id: true, title: true } } },
        });
      },
    );

    return run;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("runPlaybook failed", err);
    throw new AppError("Unable to run playbook right now", 502);
  }
}
