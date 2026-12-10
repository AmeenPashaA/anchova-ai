import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  campaignIdSchema,
  composeCampaignSchema,
  createCampaignSchema,
  generateImageSchema,
  sendCampaignSchema,
  updateCampaignSchema,
} from "./campaigns.schema.js";
import * as campaignsController from "./campaigns.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/campaigns:
 *   get:
 *     tags: [Campaigns]
 *     summary: List grounded marketing campaigns
 *     security:
 *       - bearerAuth: []
 *   post:
 *     tags: [Campaigns]
 *     summary: Create a campaign draft
 *     security:
 *       - bearerAuth: []
 * /api/campaigns/{id}/compose:
 *   post:
 *     tags: [Campaigns]
 *     summary: RAG-compose multi-section email from a private PDF
 *     security:
 *       - bearerAuth: []
 * /api/campaigns/{id}/generate-image:
 *   post:
 *     tags: [Campaigns]
 *     summary: Generate or placeholder an image for a section
 *     security:
 *       - bearerAuth: []
 * /api/campaigns/{id}/preview:
 *   get:
 *     tags: [Campaigns]
 *     summary: Render HTML preview
 *     security:
 *       - bearerAuth: []
 * /api/campaigns/{id}/send:
 *   post:
 *     tags: [Campaigns]
 *     summary: Send via Resend/SMTP when configured, otherwise log
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(campaignsController.list));
router.post("/", validate(createCampaignSchema), asyncHandler(campaignsController.create));
router.get("/:id", validate(campaignIdSchema), asyncHandler(campaignsController.getOne));
router.patch("/:id", validate(updateCampaignSchema), asyncHandler(campaignsController.update));
router.delete("/:id", validate(campaignIdSchema), asyncHandler(campaignsController.remove));
router.post("/:id/compose", validate(composeCampaignSchema), asyncHandler(campaignsController.compose));
router.post(
  "/:id/generate-image",
  validate(generateImageSchema),
  asyncHandler(campaignsController.generateImage),
);
router.get("/:id/preview", validate(campaignIdSchema), asyncHandler(campaignsController.preview));
router.post("/:id/send", validate(sendCampaignSchema), asyncHandler(campaignsController.send));

export default router;
