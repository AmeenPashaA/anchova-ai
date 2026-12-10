import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { createEvidenceSchema, evidenceIdSchema } from "./evidence.schema.js";
import * as evidenceController from "./evidence.controller.js";

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/evidence-packs:
 *   get:
 *     tags: [Evidence]
 *     summary: List audit/evidence packs
 *     security:
 *       - bearerAuth: []
 *   post:
 *     tags: [Evidence]
 *     summary: Build an evidence pack from grounded answers + insights
 *     security:
 *       - bearerAuth: []
 */
/**
 * @openapi
 * /api/evidence-packs/{id}:
 *   get:
 *     tags: [Evidence]
 *     summary: Get one evidence pack
 *     security:
 *       - bearerAuth: []
 *   delete:
 *     tags: [Evidence]
 *     summary: Delete an evidence pack
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(evidenceController.list));
router.post("/", validate(createEvidenceSchema), asyncHandler(evidenceController.create));
router.get("/:id", validate(evidenceIdSchema), asyncHandler(evidenceController.getOne));
router.delete("/:id", validate(evidenceIdSchema), asyncHandler(evidenceController.remove));

export default router;
