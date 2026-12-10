import type { Request, Response } from "express";
import * as service from "./custom-playbooks.service.js";

export async function list(req: Request, res: Response) {
  const playbooks = await service.listCustom(req.user!.id);
  res.json({ success: true, data: { playbooks } });
}

export async function create(req: Request, res: Response) {
  const playbook = await service.createCustom(req.user!.id, {
    title: req.body.title,
    description: req.body.description,
    questions: req.body.questions,
  });
  res.status(201).json({ success: true, data: { playbook } });
}

export async function remove(req: Request, res: Response) {
  await service.deleteCustom(req.user!.id, req.params.id);
  res.json({ success: true, data: { deleted: true } });
}

export async function run(req: Request, res: Response) {
  const runResult = await service.runCustom(req.user!.id, req.params.id, {
    documentId: req.body.documentId,
    strictMode: req.body.strictMode,
  });
  res.status(201).json({ success: true, data: { run: runResult } });
}
