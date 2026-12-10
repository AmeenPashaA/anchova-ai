import type { Request, Response } from "express";
import * as dashboardService from "./dashboard.service.js";

export async function get(req: Request, res: Response) {
  const data = await dashboardService.getDashboard(req.user!.id);
  res.json({ success: true, data });
}
