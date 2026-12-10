import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { createSavedSearchSchema, savedSearchIdSchema } from "./saved-searches.schema.js";
import * as controller from "./saved-searches.controller.js";

const router = Router();
router.use(requireAuth);

router.get("/", asyncHandler(controller.list));
router.post("/", validate(createSavedSearchSchema), asyncHandler(controller.create));
router.delete("/:id", validate(savedSearchIdSchema), asyncHandler(controller.remove));

export default router;
