import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { ledgerQuerySchema } from "./billing.schema.js";
import * as billingController from "./billing.controller.js";

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/billing/me:
 *   get:
 *     tags: [Billing]
 *     summary: Plan, credit balance, cost table, top-up packs
 *     security:
 *       - bearerAuth: []
 * /api/billing/ledger:
 *   get:
 *     tags: [Billing]
 *     summary: Recent credit ledger entries
 *     security:
 *       - bearerAuth: []
 * /api/billing/upgrade:
 *   post:
 *     tags: [Billing]
 *     summary: Demo upgrade to Premium (grants up to 15 credits once)
 *     security:
 *       - bearerAuth: []
 * /api/billing/top-up:
 *   post:
 *     tags: [Billing]
 *     summary: Demo top-up (Basic +3 / Premium +15)
 *     security:
 *       - bearerAuth: []
 */
router.get("/me", asyncHandler(billingController.me));
router.get("/ledger", validate(ledgerQuerySchema), asyncHandler(billingController.ledger));
router.post("/upgrade", asyncHandler(billingController.upgrade));
router.post("/top-up", asyncHandler(billingController.topUp));

export default router;
