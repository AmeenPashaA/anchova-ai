import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { chatHistorySchema, chatSchema } from "./chat.schema.js";
import * as chatController from "./chat.controller.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

/**
 * @openapi
 * /api/documents/{id}/messages:
 *   get:
 *     tags: [Chat]
 *     summary: Chat history for a document
 *     security:
 *       - bearerAuth: []
 */
router.get(
  "/:id/messages",
  validate(chatHistorySchema),
  asyncHandler(chatController.history),
);

/**
 * @openapi
 * /api/documents/{id}/chat:
 *   post:
 *     tags: [Chat]
 *     summary: Ask a question about a document
 *     security:
 *       - bearerAuth: []
 */
router.post("/:id/chat", validate(chatSchema), asyncHandler(chatController.ask));

export default router;
