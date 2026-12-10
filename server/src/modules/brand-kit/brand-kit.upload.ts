import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { env, uploadAbsolutePath } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

const brandDir = path.join(uploadAbsolutePath, "brand");
if (!fs.existsSync(brandDir)) {
  fs.mkdirSync(brandDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, brandDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".png";
    cb(null, `logo-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`);
  },
});

function fileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) {
  const ok = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.mimetype);
  if (!ok) return cb(new AppError("Only PNG, JPEG, WEBP, or SVG logos are allowed", 400));
  cb(null, true);
}

export const uploadBrandLogo = multer({
  storage,
  fileFilter,
  limits: { fileSize: Math.min(env.MAX_FILE_SIZE_MB, 5) * 1024 * 1024, files: 1 },
}).single("logo");
