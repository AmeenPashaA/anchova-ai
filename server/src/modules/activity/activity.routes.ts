import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import * as activityController from "./activity.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/activity:
 *   get:
 *     tags: [Activity]
 *     summary: Workspace activity feed
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(activityController.list));

/**
 * @openapi
 * /api/activity/questions:
 *   get:
 *     tags: [Activity]
 *     summary: Recent questions asked across documents
 *     security:
 *       - bearerAuth: []
 */
router.get("/questions", asyncHandler(activityController.recentQuestions));

export default router;
