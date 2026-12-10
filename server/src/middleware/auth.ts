import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { verifyAccessToken, type JwtPayload } from "../utils/jwt.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export type AuthUser = JwtPayload;

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Verify JWT and reject soft-disabled accounts on every protected route. */
export const requireAuth = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw new AppError("Authentication required", 401, { code: "AUTH_REQUIRED" });
  }

  const token = header.slice("Bearer ".length).trim();
  const payload = verifyAccessToken(token);

  const row = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, disabledAt: true },
  });

  if (!row) {
    throw new AppError("Authentication required", 401, { code: "AUTH_REQUIRED" });
  }
  if (row.disabledAt) {
    throw new AppError("This account has been disabled", 401, { code: "ACCOUNT_DISABLED" });
  }

  req.user = payload;
  next();
});

/** Require authenticated ADMIN (not disabled). */
export const requireAdmin = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user?.id) {
    throw new AppError("Authentication required", 401, { code: "AUTH_REQUIRED" });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, role: true, disabledAt: true },
  });

  if (!user) {
    throw new AppError("User not found", 401, { code: "AUTH_REQUIRED" });
  }
  if (user.disabledAt) {
    throw new AppError("This account has been disabled", 401, { code: "ACCOUNT_DISABLED" });
  }
  if (user.role !== "ADMIN") {
    throw new AppError("Admin access required", 403, { code: "FORBIDDEN" });
  }

  next();
});
