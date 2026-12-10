import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { env, uploadAbsolutePath } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

const avatarDir = path.join(uploadAbsolutePath, "avatars");
if (!fs.existsSync(avatarDir)) {
  fs.mkdirSync(avatarDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".png";
    cb(null, `avatar-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`);
  },
});

function fileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) {
  const ok = ["image/png", "image/jpeg", "image/webp"].includes(file.mimetype);
  if (!ok) return cb(new AppError("Only PNG, JPEG, or WEBP avatars are allowed", 400));
  cb(null, true);
}

export const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: { fileSize: Math.min(env.MAX_FILE_SIZE_MB, 2) * 1024 * 1024, files: 1 },
}).single("avatar");
