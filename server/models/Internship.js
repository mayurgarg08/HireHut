import mongoose from "mongoose";

const internshipSchema = new mongoose.Schema({
  role: { type: String, required: true },
  company: { type: String, required: true },
  logo: { type: String },
  location: { type: String },
  type: { type: String, enum: ["In-office", "Remote", "Hybrid"], required: true },
  stipend: { type: Number, required: true },
  duration: { type: String, required: true },
  applicants: { type: Number, default: 0 },
  openings: { type: Number, default: 1 },
  tags: [{ type: String }],
  featured: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Internship", internshipSchema);
