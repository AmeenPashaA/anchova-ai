import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import * as dashboardController from "./dashboard.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/dashboard:
 *   get:
 *     tags: [Dashboard]
 *     summary: Workspace dashboard stats, readiness, activity series, grounding, pins
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(dashboardController.get));

export default router;
