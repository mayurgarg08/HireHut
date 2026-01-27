import mongoose from "mongoose";

const connectionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  connectionUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  // Connection Request + Connection Status dono handle kar lega
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected", "removed"],
    default: "pending",
  },

  connectedOn: { type: Date },
  mutualConnections: { type: Number, default: 0 },

}, { timestamps: true });

const Connection = mongoose.model("Connection", connectionSchema);
export default Connection;
