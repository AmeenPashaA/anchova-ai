import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";

function parseCsv(csv: string): Array<{ email: string; name?: string; tags?: string[] }> {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const header = lines[0].toLowerCase();
  const hasHeader = header.includes("email");
  const rows = hasHeader ? lines.slice(1) : lines;
  const out: Array<{ email: string; name?: string; tags?: string[] }> = [];

  for (const line of rows) {
    const parts = line.split(",").map((p) => p.trim().replace(/^"|"$/g, ""));
    if (!parts[0] || !parts[0].includes("@")) continue;
    const email = parts[0].toLowerCase();
    const name = parts[1] || undefined;
    const tags = parts[2]
      ? parts[2]
          .split(/[|;]/)
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 20)
      : undefined;
    out.push({ email, name, tags });
  }
  return out.slice(0, 1000);
}

export async function listRecipients(userId: string) {
  return prisma.campaignRecipient.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createRecipient(
  userId: string,
  input: { email: string; name?: string; tags?: string[] },
) {
  try {
    return await prisma.campaignRecipient.create({
      data: {
        userId,
        email: input.email.toLowerCase(),
        name: input.name,
        tags: input.tags || [],
      },
    });
  } catch {
    throw new AppError("Recipient already exists", 409);
  }
}

export async function bulkCreate(userId: string, csv: string) {
  const parsed = parseCsv(csv);
  if (!parsed.length) throw new AppError("No valid emails found in CSV", 400);

  let created = 0;
  let skipped = 0;
  for (const row of parsed) {
    try {
      await prisma.campaignRecipient.create({
        data: {
          userId,
          email: row.email,
          name: row.name,
          tags: row.tags || [],
        },
      });
      created += 1;
    } catch {
      skipped += 1;
    }
  }
  return { created, skipped, total: parsed.length };
}

export async function deleteRecipient(userId: string, id: string) {
  const row = await prisma.campaignRecipient.findFirst({ where: { id, userId } });
  if (!row) throw new AppError("Recipient not found", 404);
  await prisma.campaignRecipient.delete({ where: { id } });
}

export async function bulkDelete(userId: string, ids: string[]) {
  const result = await prisma.campaignRecipient.deleteMany({
    where: { userId, id: { in: ids } },
  });
  return { deleted: result.count };
}
