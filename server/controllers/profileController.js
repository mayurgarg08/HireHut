import User from "../models/User.js";
import Resume from "../models/Resume.js";

export const getMyProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select("-password").lean();
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    const resumes = await Resume.find({ user: userId })
      .sort({ updatedAt: -1 })
      .lean();
    const resumeCount = resumes.length;
    const resumeProgress = user.resumeProgress || 0;

    return res.status(200).json({
      success: true,
      data: {
        ...user,
        resumeCount,
        resumeProgress,
        resumes,
        profileViews: user.profileViews || 0,
      },
    });
  } catch (err) {
    console.error("getMyProfile error", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const updateMyProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const update = { ...(req.body || {}) };

    // Fields users must never set on themselves (role changes go through admins only)
    for (const field of ["role", "password", "email", "googleId", "linkedinId", "blockedUsers", "mutedConversations", "_id", "profileViews"]) {
      delete update[field];
    }

    // set lastUpdated so client shows fresh timestamp immediately
    update.lastUpdated = Date.now();

    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: update },
      { new: true, runValidators: true }
    )
      .select("-password")
      .lean();
    if (!updated)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    return res.json({ success: true, data: updated });
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error("updateMyProfile error", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getUserPublicProfile = async (req, res) => {
  try {
    const targetId = req.params.id;
    if (!targetId)
      return res
        .status(400)
        .json({ success: false, message: "Missing user id" });

    const target = await User.findById(targetId)
      .select("-password -email")
      .lean();
    if (!target)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    const viewerId = req.user?._id ? String(req.user._id) : null;
    if (viewerId && String(viewerId) !== String(targetId)) {
      await User.findByIdAndUpdate(targetId, { $inc: { profileViews: 1 } });
      target.profileViews = (target.profileViews || 0) + 1;
    }

    const resumes = await Resume.find({ user: targetId })
      .sort({ updatedAt: -1 })
      .lean();
    const resumeCount = resumes.length;

    return res.json({
      success: true,
      data: {
        user: target,
        resumeCount,
        resumes,
        profileViews: target.profileViews || 0,
      },
    });
  } catch (err) {
    console.error("getUserPublicProfile error", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
