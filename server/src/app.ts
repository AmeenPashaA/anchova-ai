import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { env, uploadAbsolutePath } from "./config/env.js";
import { swaggerSpec } from "./config/swagger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import authRoutes from "./modules/auth/auth.routes.js";
import documentsRoutes from "./modules/documents/documents.routes.js";
import chatRoutes from "./modules/chat/chat.routes.js";
import compareRoutes from "./modules/compare/compare.routes.js";
import searchRoutes from "./modules/search/search.routes.js";
import playbooksRoutes from "./modules/playbooks/playbooks.routes.js";
import bookmarksRoutes from "./modules/bookmarks/bookmarks.routes.js";
import evidenceRoutes from "./modules/evidence/evidence.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import hubsRoutes from "./modules/hubs/hubs.routes.js";
import collectionsRoutes from "./modules/collections/collections.routes.js";
import customPlaybooksRoutes from "./modules/custom-playbooks/custom-playbooks.routes.js";
import activityRoutes from "./modules/activity/activity.routes.js";
import savedSearchesRoutes from "./modules/saved-searches/saved-searches.routes.js";
import brandKitRoutes from "./modules/brand-kit/brand-kit.routes.js";
import recipientsRoutes from "./modules/recipients/recipients.routes.js";
import campaignsRoutes from "./modules/campaigns/campaigns.routes.js";
import billingRoutes from "./modules/billing/billing.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import healthRoutes from "./modules/health/health.routes.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "2mb" }));
  app.use("/uploads", express.static(uploadAbsolutePath));

  app.get("/", (_req, res) => {
    res.json({
      name: "DocuMind AI API",
      version: "1.2.0",
      docs: "/api/docs",
      health: "/api/health",
    });
  });

  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
  app.use("/api/health", healthRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/billing", billingRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/hubs", hubsRoutes);
  app.use("/api/collections", collectionsRoutes);
  app.use("/api/custom-playbooks", customPlaybooksRoutes);
  app.use("/api/activity", activityRoutes);
  app.use("/api/saved-searches", savedSearchesRoutes);
  app.use("/api/documents", documentsRoutes);
  app.use("/api/documents", chatRoutes);
  app.use("/api/compare", compareRoutes);
  app.use("/api/search", searchRoutes);
  app.use("/api/playbooks", playbooksRoutes);
  app.use("/api/bookmarks", bookmarksRoutes);
  app.use("/api/evidence-packs", evidenceRoutes);
  app.use("/api/brand-kit", brandKitRoutes);
  app.use("/api/recipients", recipientsRoutes);
  app.use("/api/campaigns", campaignsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
