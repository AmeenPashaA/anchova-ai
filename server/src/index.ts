import fs from "node:fs";
import { createApp } from "./app.js";
import { env, uploadAbsolutePath } from "./config/env.js";
import { logger } from "./utils/logger.js";

if (!fs.existsSync(uploadAbsolutePath)) {
  fs.mkdirSync(uploadAbsolutePath, { recursive: true });
}

const app = createApp();

app.listen(env.PORT, () => {
  logger.info(`DocuMind API listening on http://localhost:${env.PORT}`);
  logger.info(`Swagger UI: http://localhost:${env.PORT}/api/docs`);
  logger.info(`Log files: ${logger.logsDir}`);
});
