import type { Request, Response } from "express";
import * as deadlinesService from "./deadlines.service.js";

export async function list(req: Request, res: Response) {
  const deadlines = await deadlinesService.listDeadlines(req.user!.id);
  res.json({ success: true, data: { deadlines } });
}
