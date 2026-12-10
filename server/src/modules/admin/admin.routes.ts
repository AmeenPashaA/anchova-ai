import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth, requireAdmin } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  listUsersSchema,
  patchUserSchema,
  userIdParamsSchema,
} from "./admin.schema.js";
import * as adminController from "./admin.controller.js";

const router = Router();
router.use(requireAuth, requireAdmin);

/**
 * @openapi
 * /api/admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: List users (operator)
 *     security:
 *       - bearerAuth: []
 * /api/admin/users/{id}:
 *   get:
 *     tags: [Admin]
 *     summary: User detail + ledger
 *     security:
 *       - bearerAuth: []
 *   patch:
 *     tags: [Admin]
 *     summary: Update name / plan / creditDelta
 *     security:
 *       - bearerAuth: []
 * /api/admin/users/{id}/disable:
 *   post:
 *     tags: [Admin]
 *     summary: Soft-disable user
 *     security:
 *       - bearerAuth: []
 * /api/admin/users/{id}/enable:
 *   post:
 *     tags: [Admin]
 *     summary: Re-enable user
 *     security:
 *       - bearerAuth: []
 */
router.get("/users", validate(listUsersSchema), asyncHandler(adminController.listUsers));
router.get("/users/:id", validate(userIdParamsSchema), asyncHandler(adminController.getUser));
router.patch("/users/:id", validate(patchUserSchema), asyncHandler(adminController.patchUser));
router.post(
  "/users/:id/disable",
  validate(userIdParamsSchema),
  asyncHandler(adminController.disableUser),
);
router.post(
  "/users/:id/enable",
  validate(userIdParamsSchema),
  asyncHandler(adminController.enableUser),
);

export default router;
