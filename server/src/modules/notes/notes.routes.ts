import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { createNoteSchema, listNotesSchema, noteIdSchema } from "./notes.schema.js";
import * as notesController from "./notes.controller.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

/**
 * @openapi
 * /api/documents/{id}/notes:
 *   get:
 *     tags: [Notes]
 *     summary: List document notes
 *     security:
 *       - bearerAuth: []
 *   post:
 *     tags: [Notes]
 *     summary: Add a document note
 *     security:
 *       - bearerAuth: []
 */
router.get("/", validate(listNotesSchema), asyncHandler(notesController.list));
router.post("/", validate(createNoteSchema), asyncHandler(notesController.create));
router.delete("/:noteId", validate(noteIdSchema), asyncHandler(notesController.remove));

export default router;
