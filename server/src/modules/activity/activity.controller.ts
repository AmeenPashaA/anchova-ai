import type { Request, Response } from "express";
import * as activityService from "./activity.service.js";

export async function list(req: Request, res: Response) {
  const events = await activityService.listActivity(req.user!.id);
  res.json({ success: true, data: { events } });
}

export async function recentQuestions(req: Request, res: Response) {
  const questions = await activityService.listRecentQuestions(req.user!.id);
  res.json({ success: true, data: { questions } });
}
