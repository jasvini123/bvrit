import path from "path";
import qrcode from "qrcode";
import crypto from "crypto";
import MedicalRecord from "../models/MedicalRecord.js";
import User from "../models/User.js";
import { PatientProfile } from "../models/PatientProfile.js";
import { extractTextFromPDF } from "../services/pdfParser.js";
import { extractMedicalData, summarizeMedicalReport, analyzeWithGemini } from "../services/aiExtractor.js";

// POST /api/medical/upload
export const uploadMedical = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No PDF file provided." });
    }

    const filePath = req.file.path.replace(/\\/g, "/");

    // compute file hash to avoid duplicates
    const fileBuffer = require("fs").readFileSync(req.file.path);
    const fileHash = crypto.createHash("sha256").update(fileBuffer).digest("hex");

    // check duplicates
    const existing = await MedicalRecord.findOne({ userId: req.user.id, fileHash });
    if (existing) {
      return res.status(409).json({ message: "This file has already been uploaded.", record: existing.toJSON() });
    }

    const rawText = await extractTextFromPDF(req.file.path).catch((parseErr) => {
      console.error("PDF parse error:", parseErr);
      return "";
    });

    console.log("[Upload] Extracted text (first 800 chars):", rawText.slice(0, 800));

    const structuredData = await extractMedicalData(rawText).catch((aiErr) => {
      console.error("AI extraction error:", aiErr);
      return {
        patient_name: "",
        age: "",
        blood_group: "",
        allergies: [],
        chronic_conditions: [],
        medications: [],
        emergency_notes: "AI extraction unavailable."
      };
    });

    const summaryData = await summarizeMedicalReport(rawText).catch((aiErr) => {
      console.error("AI summary error:", aiErr);
      return {
        documentType: "Unknown",
        summary: ["Summary generation failed."],
        doctorNotes: []
      };
    });

    // Perform Gemini analysis to get the standard aiAnalysis JSON required by the app
    const aiAnalysis = await analyzeWithGemini(rawText).catch((aiErr) => {
      console.error("Gemini analysis error:", aiErr);
      return {
        patient_name: structuredData.patient_name || "",
        diagnosis: "",
        risk_level: "low",
        medications: structuredData.medications || [],
        allergies: structuredData.allergies || [],
        important_notes: structuredData.emergency_notes || ""
      };
    });

    console.log("[Upload] Gemini analysis:", aiAnalysis);

    const colorfulSummary = [
      `Document Type: ${summaryData.documentType || "Unknown"}`,
      "Summary:",
      ...summaryData.summary.map((line) => `• ${line}`),
      "Doctor Notes:",
      ...summaryData.doctorNotes.map((line) => `• ${line}`)
    ].join("\n");

    const record = await MedicalRecord.create({
      userId: req.user.id,
      documentName: req.file.originalname,
      originalFile: filePath,
      rawText,
      structuredData,
      aiSummary: colorfulSummary,
      aiAnalysis,
      fileHash,
      reportType: summaryData.documentType || "General"
    });

    return res.status(201).json({ record: record.toJSON() });
  } catch (err) {
    console.error("Upload error:", err);
    return res.status(500).json({ message: "Server error during upload." });
  }
};

// GET /api/medical/user-records
export const getUserRecords = async (req, res) => {
  try {
    const records = await MedicalRecord.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.json({ records: records.map((r) => r.toJSON()) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error." });
  }
};

// GET /api/reports/:userId
export const getReports = async (req, res) => {
  try {
    if (String(req.user.id) !== String(req.params.userId)) {
      return res.status(403).json({ message: "Access denied." });
    }
    const reports = await MedicalRecord.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    return res.json({ reports: reports.map((r) => r.toJSON()) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error." });
  }
};

// GET /api/medical-profile/:userId
export const getMedicalProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const profile = await PatientProfile.findOne({ userId: req.params.userId }).lean();
    const reports = await MedicalRecord.find({ userId: req.params.userId }).sort({ createdAt: -1 }).lean();

    return res.json({
      user: {
        id: user._id,
        name: user.name,
        qrCodeUrl: user.qrCodeUrl
      },
      profile: profile || null,
      reports: reports.map((r) => ({
        id: r._id,
        documentName: r.documentName,
        createdAt: r.createdAt,
        aiSummary: r.aiSummary,
        reportType: r.reportType
      }))
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error." });
  }
};

// GET /api/medical/:recordId  (public – returns limited or full data based on auth)
export const getRecord = async (req, res) => {
  try {
    const record = await MedicalRecord.findById(req.params.recordId);
    if (!record) {
      return res.status(404).json({ message: "Record not found." });
    }

    const isOwner = req.user && String(req.user.id) === String(record.userId);
    const sd = record.structuredData;

    if (isOwner) {
      return res.json({ record: record.toJSON() });
    } else {
      return res.json({
        record: {
          id: record._id,
          structuredData: {
            patient_name: sd.patient_name,
            blood_group: sd.blood_group,
            allergies: sd.allergies,
            emergency_notes: sd.emergency_notes
          },
          createdAt: record.createdAt
        }
      });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error." });
  }
};

// GET /api/medical/qr
export const getQRCode = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    if (!user.qrCodeUrl) {
      const appUrl = process.env.PUBLIC_APP_URL || "http://localhost:5173";
      user.qrCodeUrl = `${appUrl}/medical-profile/${user._id}`;
      await user.save();
    }

    const qrDataUrl = await qrcode.toDataURL(user.qrCodeUrl, {
      width: 320,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" }
    });

    return res.json({ qrCodeUrl: user.qrCodeUrl, qrDataUrl });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error." });
  }
};

// GET /api/medical/qr/:recordId  (protected) - generate QR that links to public record page
export const getQRCodeForRecord = async (req, res) => {
  try {
    const { recordId } = req.params;
    const record = await MedicalRecord.findById(recordId).lean();
    if (!record) return res.status(404).json({ message: "Record not found" });

    const appUrl = process.env.PUBLIC_APP_URL || "http://localhost:5173";
    const recordUrl = `${appUrl}/record/${record._id}`;

    const qrDataUrl = await qrcode.toDataURL(recordUrl, {
      width: 320,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" }
    });

    return res.json({ recordUrl, qrDataUrl });
  } catch (err) {
    console.error("getQRCodeForRecord error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
