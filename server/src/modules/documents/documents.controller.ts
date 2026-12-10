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
