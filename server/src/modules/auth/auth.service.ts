import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { signAccessToken } from "../../utils/jwt.js";

function publicUser(user: { id: string; email: string; name: string; createdAt: Date }) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: { name: string; email: string; password: string }) {
  try {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new AppError("Email is already registered", 409);
    }

    const passwordHash = await hashPassword(input.password);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
    });

    const token = signAccessToken({ id: user.id, email: user.email });
    return { user: publicUser(user), token };
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("registerUser failed", err);
    throw new AppError("Registration failed. Please try again.", 500);
  }
}

export async function loginUser(input: { email: string; password: string }) {
  try {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    // Constant-ish messaging — never reveal whether email exists
    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) {
      throw new AppError("Invalid email or password", 401);
    }

    return {
      user: publicUser(user),
      token: signAccessToken({ id: user.id, email: user.email }),
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("loginUser failed", err);
    throw new AppError("Login failed. Please try again.", 500);
  }
}

export async function getUserById(id: string) {
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new AppError("User not found", 404);
    }
    return publicUser(user);
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("getUserById failed", err);
    throw new AppError("Unable to load user", 500);
  }
}
