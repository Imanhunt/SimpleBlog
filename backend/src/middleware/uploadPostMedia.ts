
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

// مسیر ذخیره فایل‌ها: backend/uploads
const uploadDir = path.resolve(process.cwd(), "uploads");

// ساخت پوشه در صورت نبودن
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// فرمت‌های مجاز
const allowedImages = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
];

const allowedVideos = [
  "video/mp4",
  "video/webm",
  "video/ogg"
];

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDir);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${randomUUID()}${extension}`);
  }
});

const fileFilter: multer.Options["fileFilter"] = (
  _req,
  file,
  callback
) => {
  if (file.fieldname === "image" && allowedImages.includes(file.mimetype)) {
    return callback(null, true);
  }

  if (file.fieldname === "video" && allowedVideos.includes(file.mimetype)) {
    return callback(null, true);
  }

  callback(new Error("فرمت فایل انتخاب‌شده مجاز نیست."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    files: 2,
    fileSize: 100 * 1024 * 1024
  }
});

const uploadPostMedia = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "video", maxCount: 1 }
]);

export default uploadPostMedia;
