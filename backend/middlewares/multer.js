import multer from "multer";
import path from "path";
import fs from "fs";

const uploadPath = path.join(process.cwd(), "uploads");

const storage = multer.diskStorage({
  // Recreate the folder on demand: it is gitignored and may be removed by
  // deploys, clean scripts or manual cleanup while the server is running.
  destination: (req, file, cb) => {
    fs.mkdir(uploadPath, { recursive: true }, (error) => cb(error, uploadPath));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, uniqueName + path.extname(file.originalname).toLowerCase());
  },
});

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) return cb(null, true);
    return cb(new Error("Only JPG, PNG, WebP or GIF images are allowed"));
  },
});

/** Remove a temporary upload without throwing if it is already gone. */
export const removeTempFile = (filePath) => {
  if (!filePath) return;
  fs.unlink(filePath, () => {});
};

export default upload;
