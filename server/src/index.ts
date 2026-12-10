import fs from "node:fs";
import { createApp } from "./app.js";
import { env, uploadAbsolutePath } from "./config/env.js";

if (!fs.existsSync(uploadAbsolutePath)) {
  fs.mkdirSync(uploadAbsolutePath, { recursive: true });
}

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`DocuMind API listening on http://localhost:${env.PORT}`);
  console.log(`Swagger UI: http://localhost:${env.PORT}/api/docs`);
});
