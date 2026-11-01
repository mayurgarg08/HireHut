import mongoose from "mongoose";

export const POST_TYPES = ["job", "internship", "course", "competition", "article"];

// One collection for everything a recruiter/admin can publish.
// Type-specific fields are optional and only used by the matching type.
const postSchema = new mongoose.Schema(
  {
    type: { type: String, enum: POST_TYPES, required: true, index: true },
    status: {
      type: String,
      enum: ["published", "draft", "closed"],
      default: "published",
      index: true,
    },

    title: { type: String, required: true, trim: true, maxlength: 150 },
    // Company (job/internship), platform (course), organizer (competition), author (article)
    organization: { type: String, required: true, trim: true, maxlength: 100 },
    logo: { type: String, trim: true, default: "" },
    coverImage: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, maxlength: 5000, default: "" },
    tags: [{ type: String, trim: true }],
    category: { type: String, trim: true, default: "" },
    applyUrl: { type: String, trim: true, default: "" },
    deadline: { type: Date },
    featured: { type: Boolean, default: false },

    // job & internship
    location: { type: String, trim: true, default: "" },
    workMode: { type: String, enum: ["Remote", "In-office", "Hybrid", ""], default: "" },
    employmentType: { type: String, trim: true, default: "" },
    experience: { type: String, trim: true, default: "" },
    salaryMin: { type: Number, min: 0 },
    salaryMax: { type: Number, min: 0 },
    stipend: { type: Number, min: 0 },
    openings: { type: Number, min: 1, default: 1 },

    // course, competition & internship
    duration: { type: String, trim: true, default: "" },
    level: { type: String, trim: true, default: "" },
    price: { type: Number, min: 0, default: 0 },
    language: { type: String, trim: true, default: "English" },

    // competition
    startDate: { type: Date },
    endDate: { type: Date },
    prize: { type: Number, min: 0, default: 0 },

    // article
    content: { type: String, maxlength: 50000, default: "" },
    readingTime: { type: Number, min: 1 },
    // Kept in sync with `content` so feeds can estimate reading time without loading the body
    wordCount: { type: Number, default: 0 },

    clicks: { type: Number, default: 0 },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

postSchema.index({ type: 1, status: 1, createdAt: -1 });

postSchema.pre("save", function (next) {
  if (this.isModified("content")) {
    this.wordCount = (this.content || "").split(/\s+/).filter(Boolean).length;
  }
  next();
});

export default mongoose.model("Post", postSchema);
