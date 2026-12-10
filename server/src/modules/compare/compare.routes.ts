import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { compareSchema } from "./compare.schema.js";
import * as compareController from "./compare.controller.js";

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/compare:
 *   get:
 *     tags: [Compare]
 *     summary: Recent document comparisons
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(compareController.list));
router.get("/templates", asyncHandler(compareController.templates));

/**
 * @openapi
 * /api/compare:
 *   post:
 *     tags: [Compare]
 *     summary: Compare two documents with grounded RAG
 *     security:
 *       - bearerAuth: []
 */
router.post("/", validate(compareSchema), asyncHandler(compareController.create));

export default router;
