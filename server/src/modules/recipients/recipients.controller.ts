import type { Request, Response } from "express";
import * as recipientsService from "./recipients.service.js";

export async function list(req: Request, res: Response) {
  const recipients = await recipientsService.listRecipients(req.user!.id);
  res.json({ success: true, data: { recipients } });
}

export async function create(req: Request, res: Response) {
  const recipient = await recipientsService.createRecipient(req.user!.id, {
    email: req.body.email,
    name: req.body.name,
    tags: req.body.tags,
  });
  res.status(201).json({ success: true, data: { recipient } });
}

export async function bulk(req: Request, res: Response) {
  const result = await recipientsService.bulkCreate(req.user!.id, req.body.csv);
  res.status(201).json({ success: true, data: result });
}

export async function remove(req: Request, res: Response) {
  await recipientsService.deleteRecipient(req.user!.id, req.params.id);
  res.json({ success: true, data: { deleted: true } });
}

export async function bulkRemove(req: Request, res: Response) {
  const result = await recipientsService.bulkDelete(req.user!.id, req.body.ids);
  res.json({ success: true, data: result });
}
