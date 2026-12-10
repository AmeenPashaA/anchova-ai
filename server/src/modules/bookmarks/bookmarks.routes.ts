import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { bookmarkIdSchema, createBookmarkSchema } from "./bookmarks.schema.js";
import * as bookmarksController from "./bookmarks.controller.js";

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/bookmarks:
 *   get:
 *     tags: [Bookmarks]
 *     summary: Saved grounded answers
 *     security:
 *       - bearerAuth: []
 *   post:
 *     tags: [Bookmarks]
 *     summary: Bookmark an assistant answer
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(bookmarksController.list));
router.post("/", validate(createBookmarkSchema), asyncHandler(bookmarksController.create));
router.delete(
  "/:id",
  validate(bookmarkIdSchema),
  asyncHandler(bookmarksController.remove),
);

export default router;
