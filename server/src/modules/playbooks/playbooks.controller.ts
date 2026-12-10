import type { Request, Response } from "express";
import * as playbooksService from "./playbooks.service.js";

export async function catalog(_req: Request, res: Response) {
  res.json({ success: true, data: { playbooks: playbooksService.listPlaybookCatalog() } });
}

export async function list(req: Request, res: Response) {
  const runs = await playbooksService.listRuns(req.user!.id);
  res.json({ success: true, data: { runs } });
}

export async function run(req: Request, res: Response) {
  const runResult = await playbooksService.runPlaybook(req.user!.id, {
    documentId: req.body.documentId,
    playbookKey: req.body.playbookKey,
    strictMode: req.body.strictMode,
  });
  res.status(201).json({ success: true, data: { run: runResult } });
}
