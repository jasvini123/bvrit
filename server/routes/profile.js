import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { PatientProfile } from "../models/PatientProfile.js";
import User from "../models/User.js";

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
  const profile = await PatientProfile.findOne({ userId: req.user.id });

  res.json({ profile: profile || null }); //  MUST return null if not found
});

router.put("/", authMiddleware, async (req, res) => {
  try {
    const update = {
      userId: req.user.id,
      bloodGroup: req.body.bloodGroup,
      dob: req.body.dob,
      allergies: Array.isArray(req.body.allergies) ? req.body.allergies : [],
      conditions: Array.isArray(req.body.conditions) ? req.body.conditions : [],
      medications: Array.isArray(req.body.medications) ? req.body.medications : [],
      emergencyContacts: Array.isArray(req.body.emergencyContacts)
        ? req.body.emergencyContacts
        : []
    };

    const profile = await PatientProfile.findOneAndUpdate(
      { userId: req.user.id },
      update,
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    const appUrl = process.env.PUBLIC_APP_URL || "http://localhost:5173";
    const user = await User.findById(req.user.id);
    if (user && !user.qrCodeUrl) {
      user.qrCodeUrl = `${appUrl}/medical-profile/${user._id}`;
      await user.save();
    }

    return res.json({ profile: profile.toJSON(), qrCodeUrl: user?.qrCodeUrl || null });
  } catch (err) {
    console.error(err);
    if (err?.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;

