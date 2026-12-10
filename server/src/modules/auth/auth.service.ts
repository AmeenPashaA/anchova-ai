import fs from "node:fs";
import path from "node:path";
import { prisma } from "../../config/prisma.js";
import { isAdminEmail, uploadAbsolutePath } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { signAccessToken } from "../../utils/jwt.js";
import { logger } from "../../utils/logger.js";
import { recordSignupGrant } from "../billing/credits.service.js";

type UserRow = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: "USER" | "ADMIN";
  plan: "BASIC" | "PREMIUM";
  creditBalance: number;
  disabledAt: Date | null;
  createdAt: Date;
};

export function publicUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    role: user.role,
    plan: user.plan,
    creditBalance: user.creditBalance,
    disabledAt: user.disabledAt,
    createdAt: user.createdAt,
  };
}

function unlinkAvatarFile(avatarUrl: string | null | undefined) {
  if (!avatarUrl || !avatarUrl.startsWith("/uploads/avatars/")) return;
  const filePath = path.join(uploadAbsolutePath, avatarUrl.replace(/^\/uploads\//, ""));
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    logger.warn("Failed to remove avatar file", { filePath, err });
  }
}

/** Promote email listed in ADMIN_EMAILS to ADMIN (idempotent; never demotes). */
async function syncAdminRole<T extends { id: string; email: string; role: "USER" | "ADMIN" }>(
  user: T,
): Promise<T> {
  if (!isAdminEmail(user.email) || user.role === "ADMIN") return user;
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { role: "ADMIN" },
  });
  return updated as unknown as T;
}

function assertActive(user: { disabledAt: Date | null }) {
  if (user.disabledAt) {
    throw new AppError("This account has been disabled", 401, { code: "ACCOUNT_DISABLED" });
  }
}

export async function registerUser(input: { name: string; email: string; password: string }) {
  try {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new AppError("Email is already registered", 409);
    }

    const passwordHash = await hashPassword(input.password);
    const role = isAdminEmail(input.email) ? "ADMIN" : "USER";
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        plan: "BASIC",
        creditBalance: 3,
        role,
      },
    });

    await recordSignupGrant(user.id);

    const token = signAccessToken({ id: user.id, email: user.email });
    return { user: publicUser(user), token };
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("registerUser failed", err);
    throw new AppError("Registration failed. Please try again.", 500);
  }
}

export async function loginUser(input: { email: string; password: string }) {
  try {
    const found = await prisma.user.findUnique({ where: { email: input.email } });
    // Constant-ish messaging — never reveal whether email exists
    if (!found) {
      throw new AppError("Invalid email or password", 401);
    }

    const ok = await verifyPassword(input.password, found.passwordHash);
    if (!ok) {
      throw new AppError("Invalid email or password", 401);
    }

    assertActive(found);
    const user = await syncAdminRole(found);

    return {
      user: publicUser(user),
      token: signAccessToken({ id: user.id, email: user.email }),
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("loginUser failed", err);
    throw new AppError("Login failed. Please try again.", 500);
  }
}

export async function getUserById(id: string) {
  try {
    const found = await prisma.user.findUnique({ where: { id } });
    if (!found) {
      throw new AppError("User not found", 404);
    }
    assertActive(found);
    const user = await syncAdminRole(found);
    return publicUser(user);
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("getUserById failed", err);
    throw new AppError("Unable to load user", 500);
  }
}

export async function updateProfile(
  userId: string,
  input: { name: string; currentPassword?: string; newPassword?: string },
) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("User not found", 404);
    assertActive(user);

    const data: { name: string; passwordHash?: string } = { name: input.name };

    if (input.newPassword) {
      if (!input.currentPassword) {
        throw new AppError("Current password is required to set a new password", 400);
      }
      const ok = await verifyPassword(input.currentPassword, user.passwordHash);
      if (!ok) throw new AppError("Current password is incorrect", 400);
      data.passwordHash = await hashPassword(input.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
    });
    return publicUser(updated);
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("updateProfile failed", err);
    throw new AppError("Unable to update profile", 500);
  }
}

export async function setAvatarUrl(userId: string, avatarUrl: string) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("User not found", 404);
    assertActive(user);

    if (user.avatarUrl && user.avatarUrl !== avatarUrl) {
      unlinkAvatarFile(user.avatarUrl);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
    });
    return publicUser(updated);
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("setAvatarUrl failed", err);
    throw new AppError("Unable to update avatar", 500);
  }
}

export async function clearAvatar(userId: string) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("User not found", 404);
    assertActive(user);

    unlinkAvatarFile(user.avatarUrl);
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: null },
    });
    return publicUser(updated);
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error("clearAvatar failed", err);
    throw new AppError("Unable to remove avatar", 500);
  }
}
