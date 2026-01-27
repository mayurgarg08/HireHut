import mongoose from "mongoose";

const savedItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    itemId: {
      type: String,
      required: true,
    },
    itemType: {
      type: String,
      enum: ["internship", "job", "course", "competition", "article"],
      required: true,
    },
    itemTitle: {
      type: String,
      required: true,
    },
    company: String,
    deadline: Date,
    metadata: {
      type: Object,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

savedItemSchema.index({ userId: 1, itemId: 1, itemType: 1 }, { unique: true });

const SavedItem = mongoose.model("SavedItem", savedItemSchema);

export default SavedItem;