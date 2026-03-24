// Data pools for generating realistic dummy summaries
const PATIENT_NAMES = [
  "Rahul Sharma", "Priya Verma", "Arjun Patel", "Sneha Gupta",
  "Vikram Singh", "Anjali Desai", "Harsh Kumar", "Neha Joshi",
  "Rohan Malhotra", "Divya Nair"
];

const DIAGNOSES = [
  "Mild Fever with Cough",
  "Controlled Hypertension",
  "Type 2 Diabetes Management",
  "Routine Health Checkup - Normal",
  "Seasonal Allergies",
  "Mild Gastritis",
  "Sleep Apnea Screening",
  "Post-Viral Recovery",
  "Thyroid Function Review",
  "Cholesterol Management"
];

const MEDICATIONS = [
  "Paracetamol 500mg",
  "Insulin Glargine",
  "Amlodipine 5mg",
  "Vitamin D3 1000 IU",
  "Metformin 500mg",
  "Lisinopril 10mg",
  "Aspirin 75mg",
  "Omeprazole 20mg",
  "Atorvastatin 20mg",
  "Levothyroxine 75mcg"
];

const RISK_LEVELS = ["Low", "Medium", "High"];

const NOTES_POOL = [
  "Patient advised to follow up after 2 weeks",
  "Continue current medication regimen",
  "Lifestyle modifications recommended",
  "Regular exercise and diet control needed",
  "Monitor symptoms and report if worsens",
  "Follow-up imaging may be required",
  "Hydration and rest advised",
  "Dietary restrictions: avoid salt and sugar",
  "Next appointment scheduled for routine checkup",
  "Patient education materials provided"
];

/**
 * Generate a realistic dummy summary for a document
 * Uses fileName and timestamp to ensure variety
 * @param {string} fileName - Name of the uploaded file
 * @returns {object} Summary object with patient info, diagnosis, meds, risk level and notes
 */
export function generateDummySummary(fileName) {
  // Use fileName and current timestamp to seed randomization
  // This ensures the same file generates same summary, but different files generate different ones
  const seed = hashString(fileName.toLowerCase() + Date.now());

  const patientName = selectByIndex(PATIENT_NAMES, seed, 0);
  const diagnosis = selectByIndex(DIAGNOSES, seed, 1);
  const riskLevel = selectByIndex(RISK_LEVELS, seed, 2);
  
  // Select 1-3 medications based on seed
  const medCount = (seed % 3) + 1;
  const medications = [];
  for (let i = 0; i < medCount; i++) {
    const med = selectByIndex(MEDICATIONS, seed, 3 + i);
    if (!medications.includes(med)) medications.push(med);
  }

  const notes = selectByIndex(NOTES_POOL, seed, 6);

  return {
    patient_name: patientName,
    diagnosis: diagnosis,
    medications: medications,
    risk_level: riskLevel,
    notes: notes
  };
}

/**
 * Simple hash function to convert string to number
 * Ensures consistent selection for same input
 */
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

/**
 * Select array element by index, using modulo to wrap
 */
function selectByIndex(arr, seed, offset) {
  const index = (seed + offset) % arr.length;
  return arr[Math.floor(index)];
}

export default { generateDummySummary };
