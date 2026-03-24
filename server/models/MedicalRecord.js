import mongoose from "mongoose";

const structuredDataSchema = new mongoose.Schema(
  {
    patient_name:      { type: String, default: "" },
    age:               { type: String, default: "" },
    blood_group:       { type: String, default: "" },
    allergies:         { type: [String], default: [] },
    chronic_conditions:{ type: [String], default: [] },
    medications:       { type: [String], default: [] },
    emergency_notes:   { type: String, default: "" }
  },
  { _id: false }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    documentName: {
      type: String,
      required: true,
      trim: true
    },
    originalFile: {
      type: String,
      required: true
    },
    rawText: {
      type: String,
      default: ""
    },
    structuredData: {
      type: structuredDataSchema,
      default: () => ({})
    },
    aiSummary: {
      type: String,
      default: ""
    },
    reportType: {
      type: String,
      default: "General"
    }
    ,
    fileHash: {
      type: String,
      required: true,
      index: true
    },
    scans: {
      type: [
        {
          time: { type: Date, default: Date.now },
          location: {
            lat: { type: Number },
            lng: { type: Number },
            approx: { type: String }
          }
        }
      ],
      default: []
    },
    aiAnalysis: {
      type: Object,
      default: () => ({})
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

// prevent duplicate uploads for same user + file
medicalRecordSchema.index({ userId: 1, fileHash: 1 }, { unique: true });

medicalRecordSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

const MedicalRecord = mongoose.model("MedicalRecord", medicalRecordSchema);
export default MedicalRecord;
