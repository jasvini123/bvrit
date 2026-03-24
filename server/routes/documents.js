import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { uploadDocument, getAllDocuments } from "../controllers/documentsController.js";

const router = express.Router();

// ensure uploads directory exists (relative to project root)
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-z0-9.\-\_]/gi, "_");
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "Unsupported file type"));
  }
});

// Single-file uploads expect form field name `file`
router.post("/upload", upload.single("file"), uploadDocument);

// Get all documents
router.get("/", getAllDocuments);

// Multer specific error handler for this router
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    console.error("[documents.router] MulterError:", err);
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ success: false, message: "File too large" });
    }
    return res.status(400).json({ success: false, message: err.message || "File upload error" });
  }
  next(err);
});

export default router;
