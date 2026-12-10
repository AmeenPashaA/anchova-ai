import bcrypt from "bcryptjs";
import { AppError } from "./AppError.js";

const BCRYPT_ROUNDS = 12;

export const PASSWORD_RULES = {
  minLength: 8,
  maxLength: 128,
  requireLetter: true,
  requireNumber: true,
} as const;

/**
 * Shared password policy for register (and future change-password).
 * Returns a human-readable list of failures (empty = valid).
 */
export function getPasswordIssues(password: string): string[] {
  const issues: string[] = [];

  if (password.length < PASSWORD_RULES.minLength) {
    issues.push(`At least ${PASSWORD_RULES.minLength} characters`);
  }
  if (password.length > PASSWORD_RULES.maxLength) {
    issues.push(`At most ${PASSWORD_RULES.maxLength} characters`);
  }
  if (PASSWORD_RULES.requireLetter && !/[A-Za-z]/.test(password)) {
    issues.push("At least one letter");
  }
  if (PASSWORD_RULES.requireNumber && !/[0-9]/.test(password)) {
    issues.push("At least one number");
  }

  return issues;
}

export function assertPasswordPolicy(password: string): void {
  const issues = getPasswordIssues(password);
  if (issues.length > 0) {
    throw new AppError("Password does not meet requirements", 400, { issues });
  }
}

export async function hashPassword(plain: string): Promise<string> {
  try {
    assertPasswordPolicy(plain);
    return await bcrypt.hash(plain, BCRYPT_ROUNDS);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("Unable to process password", 500);
  }
}

export async function verifyPassword(plain: string, passwordHash: string): Promise<boolean> {
  try {
    if (!plain || !passwordHash) return false;
    return await bcrypt.compare(plain, passwordHash);
  } catch {
    return false;
  }
}
