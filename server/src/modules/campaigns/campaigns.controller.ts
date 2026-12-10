import type { Request, Response } from "express";
import * as campaignsService from "./campaigns.service.js";

export async function list(req: Request, res: Response) {
  const campaigns = await campaignsService.listCampaigns(req.user!.id);
  res.json({ success: true, data: { campaigns } });
}

export async function getOne(req: Request, res: Response) {
  const campaign = await campaignsService.getCampaign(req.user!.id, req.params.id);
  res.json({ success: true, data: { campaign } });
}

export async function create(req: Request, res: Response) {
  const campaign = await campaignsService.createCampaign(req.user!.id, {
    title: req.body.title,
    subject: req.body.subject,
    prompt: req.body.prompt,
    layoutKey: req.body.layoutKey,
    documentId: req.body.documentId,
    brandKitId: req.body.brandKitId,
  });
  res.status(201).json({ success: true, data: { campaign } });
}

export async function update(req: Request, res: Response) {
  const campaign = await campaignsService.updateCampaign(req.user!.id, req.params.id, {
    title: req.body.title,
    subject: req.body.subject,
    prompt: req.body.prompt,
    layoutKey: req.body.layoutKey,
    documentId: req.body.documentId,
    brandKitId: req.body.brandKitId,
    sections: req.body.sections,
    status: req.body.status,
  });
  res.json({ success: true, data: { campaign } });
}

export async function remove(req: Request, res: Response) {
  await campaignsService.deleteCampaign(req.user!.id, req.params.id);
  res.json({ success: true, data: { deleted: true } });
}

export async function compose(req: Request, res: Response) {
  const result = await campaignsService.composeCampaign(req.user!.id, req.params.id, {
    prompt: req.body?.prompt,
    layoutKey: req.body?.layoutKey,
    documentId: req.body?.documentId,
  });
  res.json({ success: true, data: result });
}

export async function generateImage(req: Request, res: Response) {
  const result = await campaignsService.generateSectionImage(req.user!.id, req.params.id, {
    sectionId: req.body.sectionId,
    prompt: req.body.prompt,
  });
  res.json({ success: true, data: result });
}

export async function preview(req: Request, res: Response) {
  const result = await campaignsService.previewCampaign(req.user!.id, req.params.id);
  res.json({ success: true, data: result });
}

export async function send(req: Request, res: Response) {
  const result = await campaignsService.sendCampaign(req.user!.id, req.params.id, {
    recipientIds: req.body?.recipientIds,
  });
  res.json({ success: true, data: result });
}
