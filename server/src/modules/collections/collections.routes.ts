import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  collectionDocSchema,
  collectionIdSchema,
  createCollectionSchema,
} from "./collections.schema.js";
import * as collectionsController from "./collections.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/collections:
 *   get:
 *     tags: [Collections]
 *     summary: List document collections
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(collectionsController.list));
router.post("/", validate(createCollectionSchema), asyncHandler(collectionsController.create));
router.delete("/:id", validate(collectionIdSchema), asyncHandler(collectionsController.remove));
router.post(
  "/:id/documents",
  validate(collectionDocSchema),
  asyncHandler(collectionsController.addDoc),
);
router.delete(
  "/:id/documents",
  validate(collectionDocSchema),
  asyncHandler(collectionsController.removeDoc),
);

export default router;
