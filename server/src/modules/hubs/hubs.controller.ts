import type { Request, Response } from "express";
import * as hubsService from "./hubs.service.js";

export async function get(req: Request, res: Response) {
  const data = await hubsService.getIntelligenceHub(req.user!.id);
  res.json({ success: true, data });
}
