import type { Request, Response } from "express";
import * as notesService from "./notes.service.js";

export async function list(req: Request, res: Response) {
  const notes = await notesService.listNotes(req.user!.id, req.params.id);
  res.json({ success: true, data: { notes } });
}

export async function create(req: Request, res: Response) {
  const note = await notesService.createNote(req.user!.id, req.params.id, req.body.content);
  res.status(201).json({ success: true, data: { note } });
}

export async function remove(req: Request, res: Response) {
  await notesService.deleteNote(req.user!.id, req.params.id, req.params.noteId);
  res.json({ success: true, data: { deleted: true } });
}
