import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { logger } from "../../utils/logger.js";
import { adminAdjustCredits, adminSetPlan } from "../billing/credits.service.js";

const userListSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  plan: true,
  creditBalance: true,
  avatarUrl: true,
  disabledAt: true,
  createdAt: true,
  _count: {
    select: { documents: true, campaigns: true },
  },
} as const;

function mapListUser(u: {
  id: string;
  email: string;
  name: string;
  role: "USER" | "ADMIN";
  plan: "BASIC" | "PREMIUM";
  creditBalance: number;
  avatarUrl: string | null;
  disabledAt: Date | null;
  createdAt: Date;
  _count: { documents: number; campaigns: number };
}) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    plan: u.plan,
    creditBalance: u.creditBalance,
    avatarUrl: u.avatarUrl,
    disabledAt: u.disabledAt,
    createdAt: u.createdAt,
    documentCount: u._count.documents,
    campaignCount: u._count.campaigns,
  };
}

export async function listUsers(input: {
  q?: string;
  plan?: "BASIC" | "PREMIUM";
  role?: "USER" | "ADMIN";
  disabled?: boolean;
  page: number;
  pageSize: number;
}) {
  try {
    const where: Prisma.UserWhereInput = {};
    if (input.plan) where.plan = input.plan;
    if (input.role) where.role = input.role;
    if (input.disabled === true) where.disabledAt = { not: null };
    if (input.disabled === false) where.disabledAt = null;
    if (input.q?.trim()) {
      const q = input.q.trim();
      where.OR = [
        { email: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
      ];
    }

    const skip = (input.page - 1) * input.pageSize;
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: userListSelect,
        orderBy: { createdAt: "desc" },
        skip,
        take: input.pageSize,
      }),
    ]);

    return {
      users: users.map(mapListUser),
      total,
      page: input.page,
      pageSize: input.pageSize,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("admin listUsers failed", err);
    throw new AppError("Unable to list users", 500);
  }
}

export async function getUser(id: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        ...userListSelect,
        premiumGrantedAt: true,
      },
    });
    if (!user) throw new AppError("User not found", 404);

    const ledger = await prisma.creditLedger.findMany({
      where: { userId: id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return {
      user: {
        ...mapListUser(user),
        premiumGrantedAt: user.premiumGrantedAt,
      },
      ledger,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("admin getUser failed", err);
    throw new AppError("Unable to load user", 500);
  }
}

export async function patchUser(
  actorId: string,
  id: string,
  input: { name?: string; plan?: "BASIC" | "PREMIUM"; creditDelta?: number },
) {
  try {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) throw new AppError("User not found", 404);

    if (input.name) {
      await prisma.user.update({
        where: { id },
        data: { name: input.name },
      });
    }

    if (input.plan) {
      await adminSetPlan(id, input.plan);
    }

    if (typeof input.creditDelta === "number") {
      await adminAdjustCredits(id, input.creditDelta, { adminId: actorId });
    }

    return getUser(id);
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("admin patchUser failed", err);
    throw new AppError("Unable to update user", 500);
  }
}

export async function disableUser(actorId: string, id: string) {
  try {
    if (actorId === id) {
      throw new AppError("You cannot disable your own account", 400);
    }
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError("User not found", 404);
    if (user.disabledAt) return getUser(id);

    await prisma.user.update({
      where: { id },
      data: { disabledAt: new Date() },
    });
    return getUser(id);
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("admin disableUser failed", err);
    throw new AppError("Unable to disable user", 500);
  }
}

export async function enableUser(id: string) {
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError("User not found", 404);
    if (!user.disabledAt) return getUser(id);

    await prisma.user.update({
      where: { id },
      data: { disabledAt: null },
    });
    return getUser(id);
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("admin enableUser failed", err);
    throw new AppError("Unable to enable user", 500);
  }
}
