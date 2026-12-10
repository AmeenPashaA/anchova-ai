import type { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

type PrismaLikeError = {
  code?: string;
  meta?: unknown;
  message?: string;
};

function isPrismaError(err: unknown): err is PrismaLikeError {
  return Boolean(err && typeof err === "object" && "code" in err);
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    success: false,
    message: "Route not found",
    code: "NOT_FOUND",
  });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    const fieldErrors = err.flatten().fieldErrors;
    const formErrors = err.flatten().formErrors;
    const first =
      formErrors[0] ||
      Object.values(fieldErrors).flat().find(Boolean) ||
      "Validation failed";

    return res.status(400).json({
      success: false,
      message: first,
      code: "VALIDATION_ERROR",
      details: { fieldErrors, formErrors },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: (err.details as { code?: string } | undefined)?.code,
      details: err.details,
    });
  }

  if (err instanceof MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large"
        : err.code === "LIMIT_UNEXPECTED_FILE"
          ? "Unexpected file field. Use field name “file”."
          : err.message;

    return res.status(400).json({
      success: false,
      message,
      code: err.code,
    });
  }

  if (isPrismaError(err)) {
    if (err.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Resource already exists",
        code: "CONFLICT",
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Resource not found",
        code: "NOT_FOUND",
      });
    }
  }

  logger.error("[unhandled]", err);

  return res.status(500).json({
    success: false,
    message: env.NODE_ENV === "production" ? "Internal server error" : String(err),
    code: "INTERNAL_ERROR",
  });
}
