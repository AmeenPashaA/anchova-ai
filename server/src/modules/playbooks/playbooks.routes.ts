import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { runPlaybookSchema } from "./playbooks.schema.js";
import * as playbooksController from "./playbooks.controller.js";

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/playbooks:
 *   get:
 *     tags: [Playbooks]
 *     summary: List role playbook catalog (Legal / HR / Finance / Security)
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(playbooksController.catalog));

/**
 * @openapi
 * /api/playbooks/runs:
 *   get:
 *     tags: [Playbooks]
 *     summary: Recent playbook runs
 *     security:
 *       - bearerAuth: []
 */
router.get("/runs", asyncHandler(playbooksController.list));

/**
 * @openapi
 * /api/playbooks/run:
 *   post:
 *     tags: [Playbooks]
 *     summary: Run a playbook questionnaire against a document with grounded RAG
 *     security:
 *       - bearerAuth: []
 */
router.post("/run", validate(runPlaybookSchema), asyncHandler(playbooksController.run));

export default router;
