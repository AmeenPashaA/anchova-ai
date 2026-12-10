import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  chatHistorySchema,
  chatSchema,
  feedbackSchema,
  regenerateSchema,
} from "./chat.schema.js";
import * as chatController from "./chat.controller.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get(
  "/:id/messages",
  validate(chatHistorySchema),
  asyncHandler(chatController.history),
);

router.post("/:id/chat", validate(chatSchema), asyncHandler(chatController.ask));

/**
 * @openapi
 * /api/documents/{id}/chat/stream:
 *   post:
 *     tags: [Chat]
 *     summary: Ask with SSE token streaming
 *     security:
 *       - bearerAuth: []
 */
router.post("/:id/chat/stream", validate(chatSchema), asyncHandler(chatController.askStream));

/**
 * @openapi
 * /api/documents/{id}/messages/{messageId}/feedback:
 *   post:
 *     tags: [Chat]
 *     summary: Rate an assistant answer
 *     security:
 *       - bearerAuth: []
 */
router.post(
  "/:id/messages/:messageId/feedback",
  validate(feedbackSchema),
  asyncHandler(chatController.feedback),
);

router.post(
  "/:id/messages/:messageId/regenerate",
  validate(regenerateSchema),
  asyncHandler(chatController.regenerate),
);

export default router;
