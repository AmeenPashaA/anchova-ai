import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "./AppError.js";
import { logger } from "./logger.js";

export type JwtPayload = {
  id: string;
  email: string;
};

export function signAccessToken(payload: JwtPayload): string {
  try {
    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    } as jwt.SignOptions);
  } catch (err) {
    logger.error("JWT sign failed", err);
    throw new AppError("Unable to create session token", 500);
  }
}

export function verifyAccessToken(token: string): JwtPayload {
  if (!token?.trim()) {
    throw new AppError("Authentication required", 401);
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (!decoded || typeof decoded === "string") {
      throw new AppError("Invalid token", 401);
    }

    const id = typeof decoded.id === "string" ? decoded.id : null;
    const email = typeof decoded.email === "string" ? decoded.email : null;

    if (!id || !email) {
      throw new AppError("Invalid token payload", 401);
    }

    return { id, email };
  } catch (err) {
    if (err instanceof AppError) throw err;

    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError("Session expired. Please sign in again.", 401, { code: "TOKEN_EXPIRED" });
    }
    if (err instanceof jwt.JsonWebTokenError) {
      throw new AppError("Invalid or malformed token", 401, { code: "TOKEN_INVALID" });
    }

    throw new AppError("Authentication failed", 401);
  }
}
