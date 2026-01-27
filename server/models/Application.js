import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    internshipId: { type: String, required: true },
    internshipTitle: { type: String },
    company: { type: String },
    applyUrl: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model("Application", applicationSchema);
