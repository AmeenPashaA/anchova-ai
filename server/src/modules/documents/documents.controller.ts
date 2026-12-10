import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import * as documentsService from "./documents.service.js";

export async function list(req: Request, res: Response) {
  const documents = await documentsService.listDocuments(req.user!.id);
  res.json({ success: true, data: { documents } });
}

export async function getById(req: Request, res: Response) {
  const document = await documentsService.getDocument(req.user!.id, req.params.id);
  res.json({ success: true, data: { document } });
}

export async function upload(req: Request, res: Response) {
  if (!req.file) {
    throw new AppError("PDF file is required", 400);
  }

  const document = await documentsService.createDocument({
    userId: req.user!.id,
    originalName: req.file.originalname,
    fileName: req.file.filename,
    fileSize: req.file.size,
    mimeType: req.file.mimetype,
  });

  res.status(201).json({
    success: true,
    data: { document },
    message: "Upload received. Document is being indexed.",
  });
}

export async function remove(req: Request, res: Response) {
  await documentsService.deleteDocument(req.user!.id, req.params.id);
  res.json({ success: true, message: "Document deleted" });
}

export async function retry(req: Request, res: Response) {
  const document = await documentsService.retryDocument(req.user!.id, req.params.id);
  res.json({
    success: true,
    data: { document },
    message: "Re-indexing started.",
  });
}

export async function regenerateInsights(req: Request, res: Response) {
  const document = await documentsService.regenerateInsights(req.user!.id, req.params.id);
  res.json({ success: true, data: { document } });
}

export async function updateMeta(req: Request, res: Response) {
  const document = await documentsService.updateDocumentMeta(req.user!.id, req.params.id, {
    tags: req.body.tags,
    isFavorite: req.body.isFavorite,
    isPinned: req.body.isPinned,
    title: req.body.title,
  });
  res.json({ success: true, data: { document } });
}

export async function regenerateGlossary(req: Request, res: Response) {
  const document = await documentsService.regenerateGlossary(req.user!.id, req.params.id);
  res.json({ success: true, data: { document } });
}

export async function sensitivityScan(req: Request, res: Response) {
  const document = await documentsService.runSensitivityScan(req.user!.id, req.params.id);
  res.json({ success: true, data: { document } });
}

export async function markOpened(req: Request, res: Response) {
  const document = await documentsService.markOpened(req.user!.id, req.params.id);
  res.json({ success: true, data: { document } });
}

export async function listChunks(req: Request, res: Response) {
  const chunks = await documentsService.listChunks(req.user!.id, req.params.id);
  res.json({ success: true, data: { chunks } });
}

export async function autoTag(req: Request, res: Response) {
  const document = await documentsService.autoTagDocument(req.user!.id, req.params.id);
  res.json({ success: true, data: { document } });
}

export async function redFlagScan(req: Request, res: Response) {
  const document = await documentsService.runRedFlagScan(req.user!.id, req.params.id);
  res.json({ success: true, data: { document } });
}

export async function bulkUpdate(req: Request, res: Response) {
  const documents = await documentsService.bulkUpdateDocuments(req.user!.id, {
    documentIds: req.body.documentIds,
    isFavorite: req.body.isFavorite,
    isPinned: req.body.isPinned,
    addTag: req.body.addTag,
  });
  res.json({ success: true, data: { documents } });
}

export async function bulkDelete(req: Request, res: Response) {
  const result = await documentsService.bulkDeleteDocuments(req.user!.id, req.body.documentIds);
  res.json({ success: true, data: result });
}
