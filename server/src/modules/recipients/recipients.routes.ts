import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  bulkDeleteRecipientsSchema,
  bulkRecipientsSchema,
  createRecipientSchema,
  recipientIdSchema,
} from "./recipients.schema.js";
import * as recipientsController from "./recipients.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/recipients:
 *   get:
 *     tags: [Campaigns]
 *     summary: List campaign recipients
 *     security:
 *       - bearerAuth: []
 *   post:
 *     tags: [Campaigns]
 *     summary: Add a recipient
 *     security:
 *       - bearerAuth: []
 * /api/recipients/bulk:
 *   post:
 *     tags: [Campaigns]
 *     summary: Bulk upload recipients from CSV text (email,name,tags)
 *     security:
 *       - bearerAuth: []
 * /api/recipients/bulk-delete:
 *   post:
 *     tags: [Campaigns]
 *     summary: Delete many recipients by id
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(recipientsController.list));
router.post("/", validate(createRecipientSchema), asyncHandler(recipientsController.create));
router.post("/bulk", validate(bulkRecipientsSchema), asyncHandler(recipientsController.bulk));
router.post(
  "/bulk-delete",
  validate(bulkDeleteRecipientsSchema),
  asyncHandler(recipientsController.bulkRemove),
);
router.delete("/:id", validate(recipientIdSchema), asyncHandler(recipientsController.remove));

export default router;
