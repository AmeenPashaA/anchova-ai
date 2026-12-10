import type { Request, Response } from "express";
import * as service from "./saved-searches.service.js";

export async function list(req: Request, res: Response) {
  const searches = await service.listSaved(req.user!.id);
  res.json({ success: true, data: { searches } });
}

export async function create(req: Request, res: Response) {
  const search = await service.createSaved(req.user!.id, {
    query: req.body.query,
    mode: req.body.mode,
  });
  res.status(201).json({ success: true, data: { search } });
}

export async function remove(req: Request, res: Response) {
  await service.deleteSaved(req.user!.id, req.params.id);
  res.json({ success: true, data: { deleted: true } });
}
