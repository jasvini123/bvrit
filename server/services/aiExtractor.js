import { callGemini } from "./gemini.js";

const PROMPT_TEMPLATE = `Extract important medical information from the document below and return ONLY valid JSON with exactly this structure (no markdown, no commentary):

{
  "patient_name": "",
  "age": "",
  "blood_group": "",
  "allergies": [],
  "chronic_conditions": [],
  "medications": [],
  "emergency_notes": ""
}

If a field is not found in the document, use an empty string or empty array. Only return the JSON object.

Document:
`;
/**
 * Use the Gemini LLM to extract structured medical data from raw PDF text.
 * @param {string} rawText  The extracted text from the PDF.
 * @returns {Promise<object>} Structured medical data object.
 */
export async function extractMedicalData(rawText) {
  const prompt = PROMPT_TEMPLATE + (rawText || "").slice(0, 12000);
  const text = await callGemini(prompt).catch((err) => {
    console.error("callGemini error:", err);
    return null;
  });

  if (!text) {
    return {
      patient_name: "",
      age: "",
      blood_group: "",
      allergies: [],
      chronic_conditions: [],
      medications: [],
      emergency_notes: "AI extraction failed – please review the document manually."
    };
  }

  let cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    console.error("JSON parse error from Gemini extractMedicalData:", err);
    return {
      patient_name: "",
      age: "",
      blood_group: "",
      allergies: [],
      chronic_conditions: [],
      medications: [],
      emergency_notes: "AI extraction failed – please review the document manually."
    };
  }
}

const SUMMARY_PROMPT_TEMPLATE = `You are a medical AI assistant. Given the extracted text from a medical report, summarize in a structured JSON with point-wise bullet items.

Respond with valid JSON only (no markdown):
{
  "documentType": "",
  "summary": [""],
  "doctorNotes": [""]
}

Document text:
`;

export async function summarizeMedicalReport(rawText) {
  const prompt = SUMMARY_PROMPT_TEMPLATE + (rawText || "").slice(0, 12000);
  const text = await callGemini(prompt).catch((err) => {
    console.error("callGemini error:", err);
    return null;
  });

  if (!text) {
    return {
      documentType: "Unknown",
      summary: ["AI summary unavailable."],
      doctorNotes: []
    };
  }

  let cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed.summary)) parsed.summary = [String(parsed.summary || "")].filter(Boolean);
    if (!Array.isArray(parsed.doctorNotes)) parsed.doctorNotes = [String(parsed.doctorNotes || "")].filter(Boolean);
    return parsed;
  } catch (err) {
    console.error("JSON parse error from Gemini summarizeMedicalReport:", err);
    return {
      documentType: "Unknown",
      summary: ["AI summary unavailable."],
      doctorNotes: []
    };
  }
}

// New function: calls Gemini to produce the specified aiAnalysis JSON
const ANALYSIS_PROMPT = `Analyze the following medical report text.\n\nReturn STRICT JSON:\n{\n  "patient_name": "",\n  "diagnosis": "",\n  "risk_level": "low | medium | high",\n  "medications": [],\n  "allergies": [],\n  "important_notes": ""\n}\n\nEnsure no markdown or extra text, only valid JSON.\n\nDocument:\n`;

export async function analyzeWithGemini(rawText) {
  const prompt = ANALYSIS_PROMPT + (rawText || "").slice(0, 12000);
  const text = await callGemini(prompt);
  if (!text) throw new Error("Empty response from Gemini");

  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    // Normalize risk_level
    if (parsed.risk_level) {
      parsed.risk_level = String(parsed.risk_level).toLowerCase();
      if (!["low", "medium", "high"].includes(parsed.risk_level)) parsed.risk_level = "low";
    } else parsed.risk_level = "low";
    parsed.medications = Array.isArray(parsed.medications) ? parsed.medications : [];
    parsed.allergies = Array.isArray(parsed.allergies) ? parsed.allergies : [];
    return parsed;
  } catch (err) {
    console.error("JSON parse error from Gemini analyzeWithGemini:", err);
    throw err;
  }
}
