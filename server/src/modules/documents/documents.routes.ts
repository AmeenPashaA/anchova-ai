import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  bulkDeleteSchema,
  bulkUpdateSchema,
  documentIdSchema,
  updateDocumentMetaSchema,
} from "./documents.schema.js";
import { uploadPdf } from "./upload.js";
import * as documentsController from "./documents.controller.js";
import notesRoutes from "../notes/notes.routes.js";

const router = Router();

router.use(requireAuth);

router.get("/", asyncHandler(documentsController.list));
router.post("/", uploadPdf, asyncHandler(documentsController.upload));
router.post("/bulk-update", validate(bulkUpdateSchema), asyncHandler(documentsController.bulkUpdate));
router.post("/bulk-delete", validate(bulkDeleteSchema), asyncHandler(documentsController.bulkDelete));

router.get("/:id", validate(documentIdSchema), asyncHandler(documentsController.getById));
router.patch(
  "/:id",
  validate(updateDocumentMetaSchema),
  asyncHandler(documentsController.updateMeta),
);
router.delete("/:id", validate(documentIdSchema), asyncHandler(documentsController.remove));

router.post("/:id/retry", validate(documentIdSchema), asyncHandler(documentsController.retry));
router.post(
  "/:id/insights",
  validate(documentIdSchema),
  asyncHandler(documentsController.regenerateInsights),
);
router.post(
  "/:id/glossary",
  validate(documentIdSchema),
  asyncHandler(documentsController.regenerateGlossary),
);
router.post(
  "/:id/sensitivity",
  validate(documentIdSchema),
  asyncHandler(documentsController.sensitivityScan),
);
router.post("/:id/open", validate(documentIdSchema), asyncHandler(documentsController.markOpened));
router.get(
  "/:id/chunks",
  validate(documentIdSchema),
  asyncHandler(documentsController.listChunks),
);
router.post("/:id/auto-tag", validate(documentIdSchema), asyncHandler(documentsController.autoTag));
router.post(
  "/:id/red-flags",
  validate(documentIdSchema),
  asyncHandler(documentsController.redFlagScan),
);

router.use("/:id/notes", notesRoutes);

export default router;
