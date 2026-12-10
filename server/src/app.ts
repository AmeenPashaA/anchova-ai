import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { swaggerSpec } from "./config/swagger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import authRoutes from "./modules/auth/auth.routes.js";
import documentsRoutes from "./modules/documents/documents.routes.js";
import chatRoutes from "./modules/chat/chat.routes.js";
import compareRoutes from "./modules/compare/compare.routes.js";
import healthRoutes from "./modules/health/health.routes.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/", (_req, res) => {
    res.json({
      name: "DocuMind AI API",
      version: "1.0.0",
      docs: "/api/docs",
      health: "/api/health",
    });
  });

  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
  app.use("/api/health", healthRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/documents", documentsRoutes);
  app.use("/api/documents", chatRoutes);
  app.use("/api/compare", compareRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
