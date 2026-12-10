import type { Request, Response } from "express";
import * as evidenceService from "./evidence.service.js";

export async function list(req: Request, res: Response) {
  const packs = await evidenceService.listPacks(req.user!.id);
  res.json({ success: true, data: { packs } });
}

export async function getOne(req: Request, res: Response) {
  const pack = await evidenceService.getPack(req.user!.id, req.params.id);
  res.json({ success: true, data: { pack } });
}

export async function create(req: Request, res: Response) {
  const pack = await evidenceService.createPack(req.user!.id, {
    documentId: req.body.documentId,
    title: req.body.title,
    messageIds: req.body.messageIds,
  });
  res.status(201).json({ success: true, data: { pack } });
}

export async function remove(req: Request, res: Response) {
  await evidenceService.deletePack(req.user!.id, req.params.id);
  res.json({ success: true, data: { deleted: true } });
}
