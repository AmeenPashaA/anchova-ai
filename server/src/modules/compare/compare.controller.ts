import type { Request, Response } from "express";
import * as compareService from "./compare.service.js";
import { COMPARE_TEMPLATES } from "../../services/compare.templates.js";

export async function list(req: Request, res: Response) {
  const exchanges = await compareService.listCompares(req.user!.id);
  res.json({ success: true, data: { exchanges } });
}

export async function templates(_req: Request, res: Response) {
  res.json({ success: true, data: { templates: COMPARE_TEMPLATES } });
}

export async function create(req: Request, res: Response) {
  const exchange = await compareService.compareDocuments(req.user!.id, {
    documentAId: req.body.documentAId,
    documentBId: req.body.documentBId,
    question: req.body.question,
    strictMode: req.body.strictMode ?? true,
  });
  res.status(201).json({ success: true, data: { exchange } });
}
