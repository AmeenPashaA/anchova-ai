import type { Request, Response } from "express";
import * as authService from "./auth.service.js";

export async function register(req: Request, res: Response) {
  const result = await authService.registerUser(req.body);
  res.status(201).json({ success: true, data: result });
}

export async function login(req: Request, res: Response) {
  const result = await authService.loginUser(req.body);
  res.json({ success: true, data: result });
}

export async function me(req: Request, res: Response) {
  const user = await authService.getUserById(req.user!.id);
  res.json({ success: true, data: { user } });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await authService.updateProfile(req.user!.id, {
    name: req.body.name,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
  });
  res.json({ success: true, data: { user } });
}

export async function uploadAvatar(req: Request, res: Response) {
  const file = req.file;
  if (!file) {
    res.status(400).json({ success: false, message: "Avatar file required" });
    return;
  }
  const avatarUrl = `/uploads/avatars/${file.filename}`;
  const user = await authService.setAvatarUrl(req.user!.id, avatarUrl);
  res.json({ success: true, data: { user, avatarUrl } });
}

export async function removeAvatar(req: Request, res: Response) {
  const user = await authService.clearAvatar(req.user!.id);
  res.json({ success: true, data: { user } });
}
