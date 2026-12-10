import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { searchSchema } from "./search.schema.js";
import * as searchController from "./search.controller.js";

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/search:
 *   post:
 *     tags: [Search]
 *     summary: Cross-document semantic search (RAG) over your library
 *     security:
 *       - bearerAuth: []
 */
router.post("/", validate(searchSchema), asyncHandler(searchController.search));

export default router;
