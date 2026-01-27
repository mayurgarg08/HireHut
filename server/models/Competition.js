import mongoose from "mongoose";

const competitionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    organizer: { type: String, required: true }, 
    deadline: { type: Date, required: true },
    prize: { type: String, required: true }, 
    eligibility: { type: String }, 
    location: { type: String, default: "Online" }, 
    link: { type: String }, 
    banner: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model("Competition", competitionSchema);
