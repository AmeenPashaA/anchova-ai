import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";
import { verifyAccessToken, type JwtPayload } from "../utils/jwt.js";

export type AuthUser = JwtPayload;

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError("Authentication required", 401, { code: "AUTH_REQUIRED" });
    }

    const token = header.slice("Bearer ".length).trim();
    req.user = verifyAccessToken(token);
    next();
  } catch (err) {
    next(err);
  }
}
