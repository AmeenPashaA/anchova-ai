import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import * as deadlinesController from "./deadlines.controller.js";

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/deadlines:
 *   get:
 *     tags: [Deadlines]
 *     summary: Aggregate deadline radar from structured document insights
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(deadlinesController.list));

export default router;
