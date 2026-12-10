import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { answerQuestion } from "../../services/rag.service.js";
import { logActivity } from "../../services/activity.service.js";
import { withCredits } from "../billing/credits.service.js";

export async function listCustom(userId: string) {
  return prisma.customPlaybook.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createCustom(
  userId: string,
  input: { title: string; description?: string; questions: string[] },
) {
  const row = await prisma.customPlaybook.create({
    data: {
      userId,
      title: input.title,
      description: input.description,
      questions: input.questions,
    },
  });
  await logActivity({
    userId,
    type: "custom_playbook_created",
    summary: `Created custom playbook “${row.title}”`,
  });
  return row;
}

export async function deleteCustom(userId: string, id: string) {
  const row = await prisma.customPlaybook.findFirst({ where: { id, userId } });
  if (!row) throw new AppError("Custom playbook not found", 404);
  await prisma.customPlaybook.delete({ where: { id } });
}

export async function runCustom(
  userId: string,
  playbookId: string,
  input: { documentId: string; strictMode?: boolean },
) {
  const playbook = await prisma.customPlaybook.findFirst({
    where: { id: playbookId, userId },
  });
  if (!playbook) throw new AppError("Custom playbook not found", 404);

  const doc = await prisma.document.findFirst({
    where: { id: input.documentId, userId },
    select: { id: true, title: true, status: true },
  });
  if (!doc) throw new AppError("Document not found", 404);
  if (doc.status !== "READY") throw new AppError("Document must be READY", 409);

  const questions = Array.isArray(playbook.questions)
    ? (playbook.questions as string[]).filter((q) => typeof q === "string")
    : [];
  if (!questions.length) throw new AppError("Playbook has no questions", 400);

  const strictMode = input.strictMode ?? env.RAG_STRICT_DEFAULT;

  const { result: run } = await withCredits(
    userId,
    "playbook_run",
    { documentId: doc.id, customPlaybookId: playbook.id },
    async () => {
      const results = [];
      for (const question of questions) {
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
      const created = await prisma.playbookRun.create({
        data: {
          userId,
          documentId: doc.id,
          playbookKey: `custom:${playbook.id}`,
          title: playbook.title,
          results,
          summary: `Custom “${playbook.title}” on “${doc.title}”: ${groundedCount}/${results.length} grounded.`,
        },
        include: { document: { select: { id: true, title: true } } },
      });

      await logActivity({
        userId,
        documentId: doc.id,
        type: "playbook_run",
        summary: `Ran custom playbook “${playbook.title}” on “${doc.title}”`,
      });

      return created;
    },
  );

  return run;
}
