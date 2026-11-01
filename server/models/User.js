import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: function () {
        return !this.googleId && !this.linkedinId;
      },
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    linkedinId: {
      type: String,
      unique: true,
      sparse: true,
    },

    role: {
      type: String,
      enum: ["user", "recruiter", "admin"],
      default: "user",
    },

    // Company / organisation a recruiter posts on behalf of
    organization: {
      type: String,
      trim: true,
      default: "",
    },

    profilePicture: {
      type: String,
      default:
        "https://ui-avatars.com/api/?name=User&background=4F46E5&color=fff&size=200",
    },

    tagline: {
      type: String,
      trim: true,
      default: "Job Seeker",
    },

    summary: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    location: {
      type: String,
      default: "",
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    skills: [
      {
        type: String,
        trim: true,
      },
    ],

    socialLinks: {
      linkedin: { type: String, trim: true, default: "" },
      github: { type: String, trim: true, default: "" },
      portfolio: { type: String, trim: true, default: "" },
      twitter: { type: String, trim: true, default: "" },
    },

    blockedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    mutedConversations: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    resumeProgress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    bannerImage: {
      type: String,
      default: "",
    },

    education: {
      highSchool: {
        school: String,
        year: String,
        percentage: String,
      },
      intermediate: {
        school: String,
        year: String,
        percentage: String,
      },
      graduation: {
        college: String,
        degree: String,
        year: String,
        cgpa: String,
      },
    },

    // Work history, LinkedIn style. Dates are "YYYY-MM"; endDate is empty while `current` is true.
    experience: [
      {
        title: { type: String, required: true, trim: true, maxlength: 100 },
        company: { type: String, required: true, trim: true, maxlength: 100 },
        employmentType: {
          type: String,
          enum: ["Full-time", "Part-time", "Internship", "Freelance", "Contract", "Apprenticeship", "Self-employed", ""],
          default: "",
        },
        location: { type: String, trim: true, maxlength: 100, default: "" },
        workMode: { type: String, enum: ["On-site", "Hybrid", "Remote", ""], default: "" },
        startDate: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
        endDate: { type: String, match: /^(\d{4}-\d{2})?$/, default: "" },
        current: { type: Boolean, default: false },
        description: { type: String, trim: true, maxlength: 2000, default: "" },
        skills: [{ type: String, trim: true, maxlength: 40 }],
      },
    ],

    certifications: [
      {
        name: String,
        file: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    applicationsSubmitted: {
      type: Number,
      default: 0,
    },

    profileViews: {
      type: Number,
      default: 0,
    },

    lastUpdated: {
      type: Date,
      default: Date.now,
    },

    darkMode: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 });
userSchema.index({ googleId: 1 });
userSchema.index({ linkedinId: 1 });
userSchema.index({ blockedUsers: 1 });
userSchema.index({ mutedConversations: 1 });

userSchema.methods.hasBlocked = function (userId) {
  return this.blockedUsers.some(
    (blockedId) => blockedId.toString() === userId.toString(),
  );
};

userSchema.methods.hasConversationMuted = function (userId) {
  return this.mutedConversations.some(
    (mutedId) => mutedId.toString() === userId.toString(),
  );
};

userSchema.methods.calculateProgress = function () {
  let progress = 0;
  const fields = [
    this.name,
    this.email,
    this.phone,
    this.location,
    this.tagline,
    this.summary,
    this.skills && this.skills.length > 0,
    this.socialLinks &&
      (this.socialLinks.linkedin ||
        this.socialLinks.github ||
        this.socialLinks.portfolio),
    this.profilePicture !==
      "https://ui-avatars.com/api/?name=User&background=4F46E5&color=fff&size=200",
  ];

  const filledFields = fields.filter((field) => field).length;
  progress = Math.round((filledFields / fields.length) * 100);

  return progress;
};

userSchema.pre("save", function (next) {
  if (this.isModified() && !this.isNew) {
    this.lastUpdated = Date.now();
  }
  next();
});

const User = mongoose.model("User", userSchema);

export default User;
