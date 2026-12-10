import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  collectionDocSchema,
  collectionIdSchema,
  createCollectionSchema,
  updateCollectionSchema,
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
 *   post:
 *     tags: [Collections]
 *     summary: Create a collection
 *     security:
 *       - bearerAuth: []
 * /api/collections/{id}:
 *   patch:
 *     tags: [Collections]
 *     summary: Rename or update collection description
 *     security:
 *       - bearerAuth: []
 *   delete:
 *     tags: [Collections]
 *     summary: Delete a collection
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(collectionsController.list));
router.post("/", validate(createCollectionSchema), asyncHandler(collectionsController.create));
router.patch("/:id", validate(updateCollectionSchema), asyncHandler(collectionsController.update));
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
