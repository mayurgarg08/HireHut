import mongoose from "mongoose";

// Uploaded files (profile pictures, banners, certifications) stored in MongoDB.
// Render's free tier wipes the local disk on every restart, so files can't live there.
const mediaSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    filename: { type: String, default: "" },
    kind: { type: String, enum: ["profile", "banner", "certification"], required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.model("Media", mediaSchema);
