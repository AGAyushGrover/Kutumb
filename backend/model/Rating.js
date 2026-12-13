const mongoose = require("mongoose");

const ratingSchema = new mongoose.Schema({
  userEmail: { type: String, required: true, lowercase: true, trim: true },
  targetType: { type: String, enum: ["business", "listing"], required: true },
  ownerUserid: { type: String, required: true, trim: true },
  targetId: { type: String, default: "" },
  rating: { type: Number, required: true, min: 1, max: 5 },
}, { timestamps: true });

ratingSchema.index({ userEmail: 1, targetType: 1, ownerUserid: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model("Rating", ratingSchema);
