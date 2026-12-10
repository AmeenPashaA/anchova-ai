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

/**
 * @openapi
 * /api/documents/{id}:
 *   get:
 *     tags: [Documents]
 *     summary: Get document
 *     security:
 *       - bearerAuth: []
 */
router.get("/:id", validate(documentIdSchema), asyncHandler(documentsController.getById));

/**
 * @openapi
 * /api/documents/{id}:
 *   delete:
 *     tags: [Documents]
 *     summary: Delete document
 *     security:
 *       - bearerAuth: []
 */
router.delete("/:id", validate(documentIdSchema), asyncHandler(documentsController.remove));

export default router;
