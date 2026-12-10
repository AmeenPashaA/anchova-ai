import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";

export async function listSaved(userId: string) {
  return prisma.savedSearch.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 40,
  });
}

export async function createSaved(
  userId: string,
  input: { query: string; mode: "semantic" | "keyword" },
) {
  return prisma.savedSearch.create({
    data: { userId, query: input.query, mode: input.mode },
  });
}

export async function deleteSaved(userId: string, id: string) {
  const row = await prisma.savedSearch.findFirst({ where: { id, userId } });
  if (!row) throw new AppError("Saved search not found", 404);
  await prisma.savedSearch.delete({ where: { id } });
}
