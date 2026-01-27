import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  excerpt: { type: String }, // short description
  companyName: { type: String, required: true },
  companyLogo: { type: String },
  employmentType: { type: String }, // Full-time, Part-time etc
  minSalary: { type: Number },
  maxSalary: { type: Number },
  currency: { type: String },
  seniority: [{ type: String }],
  locationRestrictions: [{ type: String }],
  timezoneRestrictions: [{ type: String }],
  categories: [{ type: String }],
  description: { type: String }, // HTML job description
  pubDate: { type: Date },
  expiryDate: { type: Date },
  applicationLink: { type: String },
  guid: { type: String, unique: true },
});

export default mongoose.model("Job", jobSchema);
