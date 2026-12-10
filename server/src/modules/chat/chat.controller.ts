import type { Request, Response } from "express";
import * as chatService from "./chat.service.js";

export async function history(req: Request, res: Response) {
  const messages = await chatService.getChatHistory(req.user!.id, req.params.id);
  res.json({ success: true, data: { messages } });
}

export async function ask(req: Request, res: Response) {
  const result = await chatService.askQuestion(req.user!.id, req.params.id, req.body.question);
  res.status(201).json({ success: true, data: result });
}
