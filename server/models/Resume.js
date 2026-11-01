// server/models/Resume.js
import mongoose from "mongoose";

const EducationSchema = new mongoose.Schema(
  {
    institution: String,
    degree: String,
    field: String,
    startDate: String,
    endDate: String,
    gpa: String,
    description: String,
  },
  { _id: false }
);

const ExperienceSchema = new mongoose.Schema(
  {
    company: String,
    position: String,
    location: String,
    startDate: String,
    endDate: String,
    current: { type: Boolean, default: false },
    description: String,
    achievements: [String],
  },
  { _id: false }
);

const ProjectSchema = new mongoose.Schema(
  {
    name: String,
    technologies: String,
    startDate: String,
    endDate: String,
    description: String, // one achievement per line; rendered as bullet points
    link: String, // live demo
    github: String,
  },
  { _id: false }
);

const CertificationSchema = new mongoose.Schema(
  {
    name: String,
    issuer: String,
    date: String,
    location: String,
    link: String,
  },
  { _id: false }
);

const AchievementSchema = new mongoose.Schema(
  {
    description: String,
  },
  { _id: false }
);

const ResumeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  personalInfo: {
    fullName: String,
    email: String,
    phone: String,
    location: String,
    linkedin: String,
    github: String,
    portfolio: String,
    objective: String,
  },
  education: [EducationSchema],
  experience: [ExperienceSchema],
  projects: [ProjectSchema],
  skills: {
    technical: [String],
    soft: [String],
  },
  certifications: [CertificationSchema],
  achievements: [AchievementSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ResumeSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model("Resume", ResumeSchema);
