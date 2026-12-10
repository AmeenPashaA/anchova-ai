import type { Request, Response } from "express";
import * as adminService from "./admin.service.js";

export async function listUsers(req: Request, res: Response) {
  const q = req.query as {
    q?: string;
    plan?: "BASIC" | "PREMIUM";
    role?: "USER" | "ADMIN";
    disabled?: boolean;
    page?: number;
    pageSize?: number;
  };
  const data = await adminService.listUsers({
    q: q.q,
    plan: q.plan,
    role: q.role,
    disabled: q.disabled,
    page: q.page ?? 1,
    pageSize: q.pageSize ?? 20,
  });
  res.json({ success: true, data });
}

export async function getUser(req: Request, res: Response) {
  const data = await adminService.getUser(req.params.id);
  res.json({ success: true, data });
}

export async function patchUser(req: Request, res: Response) {
  const data = await adminService.patchUser(req.user!.id, req.params.id, {
    name: req.body.name,
    plan: req.body.plan,
    creditDelta: req.body.creditDelta,
  });
  res.json({ success: true, data });
}

export async function disableUser(req: Request, res: Response) {
  const data = await adminService.disableUser(req.user!.id, req.params.id);
  res.json({ success: true, data });
}

export async function enableUser(req: Request, res: Response) {
  const data = await adminService.enableUser(req.params.id);
  res.json({ success: true, data });
}
