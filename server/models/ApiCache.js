import mongoose from "mongoose";

// Responses from rate-limited third-party APIs. Stored in MongoDB (not memory)
// so server restarts on Render don't burn through monthly API quotas.
const apiCacheSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed },
  fetchedAt: { type: Date, required: true },
});

export default mongoose.model("ApiCache", apiCacheSchema);
