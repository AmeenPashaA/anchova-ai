import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { logger } from "../../utils/logger.js";
import {
  CREDIT_COSTS,
  LEDGER_REASON,
  PLAN_INCLUDED,
  TOPUP_PACKS,
  type CreditAction,
} from "./credits.constants.js";

function asJson(meta?: Record<string, unknown>): Prisma.InputJsonValue | undefined {
  if (!meta) return undefined;
  return meta as Prisma.InputJsonValue;
}

export type ConsumeResult = {
  cost: number;
  balanceAfter: number;
  action: CreditAction;
  ledgerId: string;
};

async function lockUser(tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0], userId: string) {
  await tx.$executeRaw`SELECT 1 FROM "User" WHERE id = ${userId} FOR UPDATE`;
  const user = await tx.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("User not found", 404);
  return user;
}

export function getCreditCost(action: CreditAction): number {
  return CREDIT_COSTS[action];
}

export async function getBillingSnapshot(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, creditBalance: true, premiumGrantedAt: true },
  });
  if (!user) throw new AppError("User not found", 404);

  return {
    plan: user.plan,
    creditBalance: user.creditBalance,
    premiumGrantedAt: user.premiumGrantedAt,
    costs: CREDIT_COSTS,
    packs: TOPUP_PACKS,
    included: PLAN_INCLUDED,
  };
}

export async function listLedger(userId: string, limit = 40) {
  const take = Math.min(Math.max(limit, 1), 100);
  return prisma.creditLedger.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
  });
}

/** Record signup grant (balance already defaulted to 3). */
export async function recordSignupGrant(userId: string) {
  try {
    await prisma.creditLedger.create({
      data: {
        userId,
        delta: PLAN_INCLUDED.BASIC,
        balanceAfter: PLAN_INCLUDED.BASIC,
        reason: LEDGER_REASON.SIGNUP_GRANT,
        action: null,
        meta: { plan: "BASIC" },
      },
    });
  } catch (err) {
    logger.warn("recordSignupGrant failed", err);
  }
}

/**
 * Consume credits for a billable AI action.
 * Throws 402 INSUFFICIENT_CREDITS when wallet is short.
 */
export async function assertAndConsume(
  userId: string,
  action: CreditAction,
  meta?: Record<string, unknown>,
): Promise<ConsumeResult> {
  const cost = CREDIT_COSTS[action];

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await lockUser(tx, userId);

      if (user.creditBalance < cost) {
        throw new AppError("Not enough credits for this action", 402, {
          code: "INSUFFICIENT_CREDITS",
          action,
          required: cost,
          balance: user.creditBalance,
          plan: user.plan,
        });
      }

      const balanceAfter = user.creditBalance - cost;
      await tx.user.update({
        where: { id: userId },
        data: { creditBalance: balanceAfter },
      });

      const ledger = await tx.creditLedger.create({
        data: {
          userId,
          delta: -cost,
          balanceAfter,
          reason: LEDGER_REASON.CONSUME,
          action,
          meta: asJson(meta),
        },
      });

      return { cost, balanceAfter, action, ledgerId: ledger.id };
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("assertAndConsume failed", err);
    throw new AppError("Unable to meter credits", 500);
  }
}

/** Refund after OpenRouter / pipeline hard failure. */
export async function refundCredits(
  userId: string,
  action: CreditAction,
  meta?: Record<string, unknown>,
): Promise<number> {
  const cost = CREDIT_COSTS[action];

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await lockUser(tx, userId);
      const balanceAfter = user.creditBalance + cost;
      await tx.user.update({
        where: { id: userId },
        data: { creditBalance: balanceAfter },
      });
      await tx.creditLedger.create({
        data: {
          userId,
          delta: cost,
          balanceAfter,
          reason: LEDGER_REASON.REFUND,
          action,
          meta: asJson(meta),
        },
      });
      return balanceAfter;
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("refundCredits failed", err);
    throw new AppError("Unable to refund credits", 500);
  }
}

/** Demo upgrade — first time sets balance to at least Premium included (15). */
export async function upgradeToPremium(userId: string) {
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await lockUser(tx, userId);

      if (user.plan === "PREMIUM" && user.premiumGrantedAt) {
        return {
          plan: user.plan,
          creditBalance: user.creditBalance,
          alreadyPremium: true,
        };
      }

      let balanceAfter = user.creditBalance;
      let grantDelta = 0;

      if (!user.premiumGrantedAt) {
        const target = PLAN_INCLUDED.PREMIUM;
        if (user.creditBalance < target) {
          grantDelta = target - user.creditBalance;
          balanceAfter = target;
        }
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          plan: "PREMIUM",
          creditBalance: balanceAfter,
          premiumGrantedAt: user.premiumGrantedAt ?? new Date(),
        },
      });

      if (grantDelta > 0) {
        await tx.creditLedger.create({
          data: {
            userId,
            delta: grantDelta,
            balanceAfter,
            reason: LEDGER_REASON.PLAN_GRANT,
            action: null,
            meta: { from: user.plan, to: "PREMIUM" },
          },
        });
      }

      return {
        plan: updated.plan,
        creditBalance: updated.creditBalance,
        alreadyPremium: false,
        granted: grantDelta,
      };
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("upgradeToPremium failed", err);
    throw new AppError("Unable to upgrade plan", 500);
  }
}

/**
 * Consume → run work → refund on thrown errors (except insufficient-credit itself).
 */
export async function withCredits<T>(
  userId: string,
  action: CreditAction,
  meta: Record<string, unknown> | undefined,
  work: () => Promise<T>,
): Promise<{ result: T; balanceAfter: number }> {
  const consumed = await assertAndConsume(userId, action, meta);
  try {
    const result = await work();
    return { result, balanceAfter: consumed.balanceAfter };
  } catch (err) {
    try {
      await refundCredits(userId, action, {
        ...meta,
        refundBecause: err instanceof Error ? err.message : "work_failed",
      });
    } catch (refundErr) {
      logger.error("withCredits refund failed", refundErr);
    }
    throw err;
  }
}

/** Demo top-up — pack size depends on current plan. */
export async function topUpCredits(userId: string) {
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await lockUser(tx, userId);
      const pack = TOPUP_PACKS[user.plan];
      const balanceAfter = user.creditBalance + pack;

      await tx.user.update({
        where: { id: userId },
        data: { creditBalance: balanceAfter },
      });

      await tx.creditLedger.create({
        data: {
          userId,
          delta: pack,
          balanceAfter,
          reason: LEDGER_REASON.TOPUP,
          action: null,
          meta: { plan: user.plan, pack },
        },
      });

      return {
        plan: user.plan,
        creditBalance: balanceAfter,
        added: pack,
      };
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("topUpCredits failed", err);
    throw new AppError("Unable to top up credits", 500);
  }
}

/** Operator admin credit adjustment (positive or negative). */
export async function adminAdjustCredits(
  userId: string,
  delta: number,
  meta?: Record<string, unknown>,
) {
  if (!Number.isInteger(delta) || delta === 0) {
    throw new AppError("creditDelta must be a non-zero integer", 400);
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await lockUser(tx, userId);
      const balanceAfter = user.creditBalance + delta;
      if (balanceAfter < 0) {
        throw new AppError("Adjustment would make balance negative", 400, {
          code: "CREDIT_OVERDRAFT",
          details: { creditBalance: user.creditBalance, requestedDelta: delta },
        });
      }

      await tx.user.update({
        where: { id: userId },
        data: { creditBalance: balanceAfter },
      });

      await tx.creditLedger.create({
        data: {
          userId,
          delta,
          balanceAfter,
          reason: LEDGER_REASON.ADMIN_ADJUST,
          action: null,
          meta: asJson(meta ?? {}),
        },
      });

      return {
        plan: user.plan,
        creditBalance: balanceAfter,
        delta,
      };
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("adminAdjustCredits failed", err);
    throw new AppError("Unable to adjust credits", 500);
  }
}

/** Operator admin plan change; first Premium grant uses included pool floor. */
export async function adminSetPlan(userId: string, plan: "BASIC" | "PREMIUM") {
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await lockUser(tx, userId);
      if (user.plan === plan) {
        return {
          plan: user.plan,
          creditBalance: user.creditBalance,
          granted: 0,
        };
      }

      let balanceAfter = user.creditBalance;
      let grantDelta = 0;
      let premiumGrantedAt = user.premiumGrantedAt;

      if (plan === "PREMIUM" && !user.premiumGrantedAt) {
        const target = PLAN_INCLUDED.PREMIUM;
        if (user.creditBalance < target) {
          grantDelta = target - user.creditBalance;
          balanceAfter = target;
        }
        premiumGrantedAt = new Date();
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          plan,
          creditBalance: balanceAfter,
          premiumGrantedAt,
        },
      });

      if (grantDelta > 0) {
        await tx.creditLedger.create({
          data: {
            userId,
            delta: grantDelta,
            balanceAfter,
            reason: LEDGER_REASON.PLAN_GRANT,
            action: null,
            meta: { from: user.plan, to: plan, via: "admin" },
          },
        });
      }

      return {
        plan: updated.plan,
        creditBalance: updated.creditBalance,
        granted: grantDelta,
      };
    });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("adminSetPlan failed", err);
    throw new AppError("Unable to set plan", 500);
  }
}
