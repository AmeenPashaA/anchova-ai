import type { Request, Response } from "express";
import * as collectionsService from "./collections.service.js";

export async function list(req: Request, res: Response) {
  const collections = await collectionsService.listCollections(req.user!.id);
  res.json({ success: true, data: { collections } });
}

export async function create(req: Request, res: Response) {
  const collection = await collectionsService.createCollection(req.user!.id, {
    name: req.body.name,
    description: req.body.description,
  });
  res.status(201).json({ success: true, data: { collection } });
}

export async function update(req: Request, res: Response) {
  const collection = await collectionsService.updateCollection(req.user!.id, req.params.id, {
    name: req.body.name,
    description: req.body.description,
  });
  res.json({ success: true, data: { collection } });
}

export async function remove(req: Request, res: Response) {
  await collectionsService.deleteCollection(req.user!.id, req.params.id);
  res.json({ success: true, data: { deleted: true } });
}

export async function addDoc(req: Request, res: Response) {
  const collection = await collectionsService.addDocument(
    req.user!.id,
    req.params.id,
    req.body.documentId,
  );
  res.status(201).json({ success: true, data: { collection } });
}

export async function removeDoc(req: Request, res: Response) {
  await collectionsService.removeDocument(req.user!.id, req.params.id, req.body.documentId);
  res.json({ success: true, data: { removed: true } });
}
