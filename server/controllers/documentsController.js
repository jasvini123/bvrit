import fs from "fs";
import path from "path";
import Document from "../models/Document.js";
import { generateDummySummary } from "../services/dummySummaryGenerator.js";
import { extractTextFromPDF } from "../services/pdfParser.js";

export const uploadDocument = async (req, res) => {
  try {
    console.log("[UploadDocument] req.file:", req.file);
    console.log("[UploadDocument] req.body:", req.body);

    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(req.file.mimetype)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
      return res.status(415).json({ success: false, message: "Unsupported file type" });
    }

    let extractedText = "";
    if (req.file.mimetype === "application/pdf") {
      try {
        extractedText = await extractTextFromPDF(req.file.path);
        console.log("[UploadDocument] extractedText (first 400):", extractedText?.slice(0,400));
      } catch (err) {
        console.error("[UploadDocument] pdf extraction error:", err);
      }
    }

    // Generate realistic dummy summary based on filename
    const summary = generateDummySummary(req.file.originalname);
    console.log("[UploadDocument] generated summary:", summary);

    // Save document to MongoDB
    const document = await Document.create({
      fileName: req.file.originalname,
      filePath: req.file.path.replace(/\\/g, "/"),
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      summary: summary,
      extractedText: extractedText
    });

    console.log("[UploadDocument] document saved:", document);

    return res.status(201).json({
      success: true,
      message: "File uploaded and processed successfully",
      document: document.toJSON()
    });
  } catch (err) {
    console.error("[UploadDocument] error:", err);
    return res.status(500).json({ success: false, message: "Server error during upload" });
  }
};

/**
 * Get all uploaded documents
 */
export const getAllDocuments = async (req, res) => {
  try {
    const documents = await Document.find().sort({ createdAt: -1 });
    return res.json({
      success: true,
      documents: documents.map(doc => doc.toJSON())
    });
  } catch (err) {
    console.error("[getAllDocuments] error:", err);
    return res.status(500).json({ success: false, message: "Server error fetching documents" });
  }
};

export default { uploadDocument, getAllDocuments };
