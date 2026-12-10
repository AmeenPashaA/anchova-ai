import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { loginSchema, registerSchema, updateProfileSchema } from "./auth.schema.js";
import { uploadAvatar } from "./auth.upload.js";
import * as authController from "./auth.controller.js";

const router = Router();

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *     responses:
 *       201:
 *         description: Created
 */
router.post("/register", validate(registerSchema), asyncHandler(authController.register));

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login
 */
router.post("/login", validate(loginSchema), asyncHandler(authController.login));

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Current user
 *     security:
 *       - bearerAuth: []
 */
router.get("/me", requireAuth, asyncHandler(authController.me));

/**
 * @openapi
 * /api/auth/me:
 *   patch:
 *     tags: [Auth]
 *     summary: Update profile (name, optional password)
 *     security:
 *       - bearerAuth: []
 */
router.patch(
  "/me",
  requireAuth,
  validate(updateProfileSchema),
  asyncHandler(authController.updateProfile),
);

/**
 * @openapi
 * /api/auth/me/avatar:
 *   post:
 *     tags: [Auth]
 *     summary: Upload profile avatar (PNG/JPEG/WEBP)
 *     security:
 *       - bearerAuth: []
 */
router.post(
  "/me/avatar",
  requireAuth,
  uploadAvatar,
  asyncHandler(authController.uploadAvatar),
);

/**
 * @openapi
 * /api/auth/me/avatar:
 *   delete:
 *     tags: [Auth]
 *     summary: Remove profile avatar
 *     security:
 *       - bearerAuth: []
 */
router.delete("/me/avatar", requireAuth, asyncHandler(authController.removeAvatar));

export default router;
