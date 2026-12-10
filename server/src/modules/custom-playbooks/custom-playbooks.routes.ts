import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  createCustomPlaybookSchema,
  customPlaybookIdSchema,
  runCustomPlaybookSchema,
} from "./custom-playbooks.schema.js";
import * as controller from "./custom-playbooks.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/custom-playbooks:
 *   get:
 *     tags: [CustomPlaybooks]
 *     summary: List user-defined playbooks
 *     security:
 *       - bearerAuth: []
 */
router.get("/", asyncHandler(controller.list));
router.post("/", validate(createCustomPlaybookSchema), asyncHandler(controller.create));
router.delete("/:id", validate(customPlaybookIdSchema), asyncHandler(controller.remove));
router.post("/:id/run", validate(runCustomPlaybookSchema), asyncHandler(controller.run));

export default router;
