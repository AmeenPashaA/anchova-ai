import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { upsertBrandKitSchema } from "./brand-kit.schema.js";
import { uploadBrandLogo } from "./brand-kit.upload.js";
import * as brandKitController from "./brand-kit.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/brand-kit:
 *   get:
 *     tags: [Campaigns]
 *     summary: Get brand kit for grounded campaigns
 *     security:
 *       - bearerAuth: []
 *   put:
 *     tags: [Campaigns]
 *     summary: Upsert brand kit (name, colors, logo URL, footer)
 *     security:
 *       - bearerAuth: []
 * /api/brand-kit/logo:
 *   post:
 *     tags: [Campaigns]
 *     summary: Upload brand logo image
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(brandKitController.get));
router.put("/", validate(upsertBrandKitSchema), asyncHandler(brandKitController.upsert));
router.post("/logo", uploadBrandLogo, asyncHandler(brandKitController.uploadLogo));

export default router;
