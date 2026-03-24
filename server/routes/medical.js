import express from "express";
import multer from "multer";
import path from "path";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  uploadMedical,
  getUserRecords,
  getRecord,
  getQRCode,
  getQRCodeForRecord,
  getReports,
  getMedicalProfile
} from "../controllers/medicalController.js";

const router = express.Router();

// Multer config – store PDFs in /uploads, max 10 MB
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed."));
    }
  }
});

// All routes below require auth (except getRecord which uses optional auth)

// POST /api/medical/upload
router.post("/upload", authMiddleware, upload.single("pdf"), uploadMedical);
// POST /api/medical/scan - record a QR/record scan (public)
router.post("/scan", async (req, res) => {
  try {
    const { recordId, userId, lat, lng, approx } = req.body;
    if (!recordId && !userId) return res.status(400).json({ message: "recordId or userId required" });

    // attach scan to record if recordId provided
    if (recordId) {
      const rec = await (await import("../models/MedicalRecord.js")).default.findById(recordId);
      if (!rec) return res.status(404).json({ message: "Record not found" });
      rec.scans.push({ location: { lat, lng, approx } });
      await rec.save();
      return res.json({ message: "Scan logged" });
    }

    // otherwise attach to latest record of user
    if (userId) {
      const rec = await (await import("../models/MedicalRecord.js")).default.findOne({ userId }).sort({ createdAt: -1 });
      if (!rec) return res.status(404).json({ message: "No record for user" });
      rec.scans.push({ location: { lat, lng, approx } });
      await rec.save();
      return res.json({ message: "Scan logged" });
    }
  } catch (err) {
    console.error("Scan log error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/medical/user-records
router.get("/user-records", authMiddleware, getUserRecords);

// GET /api/reports/:userId
router.get("/reports/:userId", authMiddleware, getReports);

// GET /api/medical/qr (one fixed user QR)
router.get("/qr", authMiddleware, getQRCode);
// QR for a specific record
router.get("/qr/:recordId", authMiddleware, getQRCodeForRecord);

// Public medical profile page for QR scanning
router.get("/medical-profile/:userId", getMedicalProfile);

// GET /api/medical/:recordId  (public – auth optional via try/catch in controller)
router.get("/:recordId", (req, res, next) => {
  // Try to authenticate but don't fail if no token
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.replace("Bearer ", "") : null;
  if (token) {
    return authMiddleware(req, res, next);
  }
  next();
}, getRecord);

// Multer error handler
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message === "Only PDF files are allowed.") {
    return res.status(400).json({ message: err.message });
  }
  next(err);
});

export default router;
