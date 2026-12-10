import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import * as chatService from "./chat.service.js";

export async function history(req: Request, res: Response) {
  const messages = await chatService.getChatHistory(req.user!.id, req.params.id);
  res.json({ success: true, data: { messages } });
}

export async function ask(req: Request, res: Response) {
  const strictMode =
    typeof req.body.strictMode === "boolean" ? req.body.strictMode : env.RAG_STRICT_DEFAULT;
  const result = await chatService.askQuestion(
    req.user!.id,
    req.params.id,
    req.body.question,
    strictMode,
  );
  res.status(201).json({ success: true, data: result });
}

export async function askStream(req: Request, res: Response) {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const strictMode =
    typeof req.body.strictMode === "boolean" ? req.body.strictMode : env.RAG_STRICT_DEFAULT;

  await chatService.askQuestionStream(
    req.user!.id,
    req.params.id,
    req.body.question,
    res,
    strictMode,
  );
}

export async function feedback(req: Request, res: Response) {
  const message = await chatService.setMessageFeedback(
    req.user!.id,
    req.params.id,
    req.params.messageId,
    req.body.feedback,
  );
  res.json({ success: true, data: { message } });
}

export async function regenerate(req: Request, res: Response) {
  const strictMode =
    typeof req.body.strictMode === "boolean" ? req.body.strictMode : env.RAG_STRICT_DEFAULT;
  const message = await chatService.regenerateAnswer(
    req.user!.id,
    req.params.id,
    req.params.messageId,
    strictMode,
  );
  res.json({ success: true, data: { message } });
}
