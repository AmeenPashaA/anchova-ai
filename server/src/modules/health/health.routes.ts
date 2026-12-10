import { Router } from "express";
import { prisma } from "../../config/prisma.js";

const router = Router();

/**
 * @openapi
 * /api/health:
 *   get:
 *     tags: [Health]
 *     summary: Health check
 */
router.get("/", async (_req, res) => {
  let database: "up" | "down" = "down";
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = "up";
  } catch {
    database = "down";
  }

  res.status(database === "up" ? 200 : 503).json({
    success: database === "up",
    data: {
      service: "documind-api",
      database,
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
