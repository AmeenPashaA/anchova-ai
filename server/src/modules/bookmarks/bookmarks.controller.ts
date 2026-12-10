import type { Request, Response } from "express";
import * as bookmarksService from "./bookmarks.service.js";

export async function list(req: Request, res: Response) {
  const bookmarks = await bookmarksService.listBookmarks(req.user!.id);
  res.json({ success: true, data: { bookmarks } });
}

export async function create(req: Request, res: Response) {
  const bookmark = await bookmarksService.createBookmark(req.user!.id, {
    documentId: req.body.documentId,
    messageId: req.body.messageId,
    label: req.body.label,
  });
  res.status(201).json({ success: true, data: { bookmark } });
}

export async function remove(req: Request, res: Response) {
  await bookmarksService.deleteBookmark(req.user!.id, req.params.id);
  res.json({ success: true, data: { deleted: true } });
}
