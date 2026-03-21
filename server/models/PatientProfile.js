import mongoose from "mongoose";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const medicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    frequency: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    relationship: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const patientProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    bloodGroup: {
      type: String,
      required: true,
      enum: BLOOD_GROUPS
    },
    dob: {
      type: Date,
      required: true
    },
    allergies: {
      type: [String],
      default: []
    },
    conditions: {
      type: [String],
      default: []
    },
    medications: {
      type: [medicationSchema],
      default: []
    },
    emergencyContacts: {
      type: [emergencyContactSchema],
      default: []
    }
  },
  {
    timestamps: { createdAt: false, updatedAt: true }
  }
);

patientProfileSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

export const PatientProfile = mongoose.model("PatientProfile", patientProfileSchema);
export { BLOOD_GROUPS };

