const mongoose = require("mongoose");

const emailVerificationSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  purpose: { type: String, enum: ["signup", "password_reset"], default: "signup" },
  otpHash: { type: String, required: true },
  verificationTokenHash: { type: String, default: null },
  expiresAt: { type: Date, required: true, expires: 0 },
  verifiedAt: { type: Date, default: null },
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, required: true },
}, { timestamps: true });

module.exports = mongoose.model("EmailVerification", emailVerificationSchema);
