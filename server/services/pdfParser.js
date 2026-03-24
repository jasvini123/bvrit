import fs from "fs";
import { createRequire } from "module";

// pdf-parse is a CommonJS module; use createRequire for ESM compatibility
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

/**
 * Extract raw text from a PDF file path.
 * @param {string} filePath  Absolute or relative path to the PDF file.
 * @returns {Promise<string>} The extracted text content.
 */
export async function extractTextFromPDF(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  return data.text;
}
