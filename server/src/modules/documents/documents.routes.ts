import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { documentIdSchema } from "./documents.schema.js";
import { uploadPdf } from "./upload.js";
import * as documentsController from "./documents.controller.js";

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/documents:
 *   get:
 *     tags: [Documents]
 *     summary: List documents
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(documentsController.list));

/**
 * @openapi
 * /api/documents:
 *   post:
 *     tags: [Documents]
 *     summary: Upload a PDF
 *     security:
 *       - bearerAuth: []
 */
router.post("/", uploadPdf, asyncHandler(documentsController.upload));

router.get("/:id", validate(documentIdSchema), asyncHandler(documentsController.getById));
router.delete("/:id", validate(documentIdSchema), asyncHandler(documentsController.remove));

/**
 * @openapi
 * /api/documents/{id}/retry:
 *   post:
 *     tags: [Documents]
 *     summary: Re-index a failed or ready document
 *     security:
 *       - bearerAuth: []
 */
router.post("/:id/retry", validate(documentIdSchema), asyncHandler(documentsController.retry));

/**
 * @openapi
 * /api/documents/{id}/insights:
 *   post:
 *     tags: [Documents]
 *     summary: Regenerate summary and suggested questions
 *     security:
 *       - bearerAuth: []
 */
router.post(
  "/:id/insights",
  validate(documentIdSchema),
  asyncHandler(documentsController.regenerateInsights),
);

export default router;
