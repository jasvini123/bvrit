import mongoose from "mongoose";

const summarySchema = new mongoose.Schema(
  {
    patient_name: { type: String, default: "" },
    diagnosis: { type: String, default: "" },
    medications: { type: [String], default: [] },
    risk_level: { type: String, enum: ["Low", "Medium", "High"], default: "Low" },
    notes: { type: String, default: "" }
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    mimeType: { type: String, default: "application/pdf" },
    fileSize: { type: Number, default: 0 },
    summary: { type: summarySchema, required: true },
    extractedText: { type: String, default: "" }
  },
  { timestamps: true }
);

documentSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

const Document = mongoose.model("Document", documentSchema);
export default Document;
