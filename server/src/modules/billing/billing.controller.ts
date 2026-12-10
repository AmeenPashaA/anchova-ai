import type { Request, Response } from "express";
import * as creditsService from "./credits.service.js";

export async function me(req: Request, res: Response) {
  const data = await creditsService.getBillingSnapshot(req.user!.id);
  res.json({ success: true, data });
}

export async function ledger(req: Request, res: Response) {
  const limit = req.query.limit ? Number(req.query.limit) : 40;
  const rows = await creditsService.listLedger(req.user!.id, Number.isFinite(limit) ? limit : 40);
  res.json({ success: true, data: { ledger: rows } });
}

export async function upgrade(req: Request, res: Response) {
  const result = await creditsService.upgradeToPremium(req.user!.id);
  res.json({ success: true, data: result });
}

export async function topUp(req: Request, res: Response) {
  const result = await creditsService.topUpCredits(req.user!.id);
  res.json({ success: true, data: result });
}
