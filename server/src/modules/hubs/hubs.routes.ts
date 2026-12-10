import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import * as hubsController from "./hubs.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/hubs/intelligence:
 *   get:
 *     tags: [Hubs]
 *     summary: Parties, obligations, risks, deadlines, and red flags across library
 *     security:
 *       - bearerAuth: []
 */
router.get("/intelligence", asyncHandler(hubsController.get));

export default router;
