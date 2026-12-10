import type { Request, Response } from "express";
import * as brandKitService from "./brand-kit.service.js";

export async function get(req: Request, res: Response) {
  const brandKit = await brandKitService.getBrandKit(req.user!.id);
  res.json({ success: true, data: { brandKit } });
}

export async function upsert(req: Request, res: Response) {
  const brandKit = await brandKitService.upsertBrandKit(req.user!.id, {
    brandName: req.body.brandName,
    tagline: req.body.tagline,
    logoUrl: req.body.logoUrl,
    primaryColor: req.body.primaryColor,
    accentColor: req.body.accentColor,
    footerHtml: req.body.footerHtml,
    replyTo: req.body.replyTo,
  });
  res.json({ success: true, data: { brandKit } });
}

export async function uploadLogo(req: Request, res: Response) {
  const file = req.file;
  if (!file) {
    res.status(400).json({ success: false, message: "Logo file required" });
    return;
  }
  const logoUrl = `/uploads/brand/${file.filename}`;
  const brandKit = await brandKitService.setLogoUrl(req.user!.id, logoUrl);
  res.json({ success: true, data: { brandKit, logoUrl } });
}
