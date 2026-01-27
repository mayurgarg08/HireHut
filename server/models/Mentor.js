import mongoose from "mongoose";

const articleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    expertise: { type: String, required: true }, 
    experience: { type: String, required: true }, 
    bio: { type: String }, 
    profilePic: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model("Article", articleSchema);
