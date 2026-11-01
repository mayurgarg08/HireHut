import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Message from "../models/Message.js";
import Connection from "../models/Connection.js";
import Post from "../models/Post.js";
import Media from "../models/Media.js";
import { saveMedia, deleteMediaByUrl } from "../services/media.js";

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1h" });
};

export const registerUser = async (req, res) => {
  const { name, email, password, role = "user", organization, adminCode } = req.body;

  try {
    if (!["user", "recruiter", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid account type" });
    }

    if (role === "recruiter" && !organization?.trim()) {
      return res
        .status(400)
        .json({ message: "Company / organization name is required for recruiters" });
    }

    // Admin accounts need the secret code from the server environment.
    // If ADMIN_SIGNUP_CODE is not set, admin signup is disabled entirely.
    if (role === "admin") {
      if (!process.env.ADMIN_SIGNUP_CODE || adminCode !== process.env.ADMIN_SIGNUP_CODE) {
        return res.status(403).json({ message: "Invalid admin access code" });
      }
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      organization: organization?.trim() || "",
      tagline: role === "recruiter" ? "Recruiter" : role === "admin" ? "Admin" : undefined,
    });

    const token = jwt.sign({ id: newUser._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(201).json({
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      token,
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        organization: newUser.organization,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Server error" });
  }
};

export const loginUser = async (req, res) => {
  const { email, password, role, adminCode } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (!user.password) {
      return res.status(400).json({
        message: "This account uses Google login. Please sign in with Google.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Accounts created before roles existed have no role field
    const accountRole = user.role || "user";
    const ROLE_LABELS = { user: "Job Seeker", recruiter: "Recruiter", admin: "Admin" };
    if (role && role !== accountRole) {
      return res.status(403).json({
        message: `This account is registered as a ${ROLE_LABELS[accountRole]}. Select "${ROLE_LABELS[accountRole]}" to log in.`,
      });
    }

    // Admins always need the access code, whichever client is calling
    if (accountRole === "admin") {
      if (!process.env.ADMIN_SIGNUP_CODE || adminCode !== process.env.ADMIN_SIGNUP_CODE) {
        return res.status(403).json({ message: "Invalid admin access code" });
      }
    }

    const token = jwt.sign(
      { id: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.organization,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { name, email, password } = req.body;

    if (name) user.name = name;
    if (email) user.email = email;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      token: generateToken(updatedUser._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Server error" });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user).select("-password");

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message || "Server error" });
  }
};

export const getSuggestedUsers = async (req, res) => {
  try {
    console.log("req.user:", req.user);

    const loggedInUserId = req.user._id;

    // fetch the real DB field ("name") and other info
    const users = await User.find({
      _id: { $ne: loggedInUserId }, // exclude current user
    })
      .select("name headline company position location")
      .limit(10);

    // normalize shape so frontend can use `fullName`
    const suggestions = users.map((u) => ({
      _id: u._id,
      fullName: u.name || "",
      headline: u.headline || "",
      company: u.company || "",
      position: u.position || "",
      location: u.location || "",
    }));

    return res.json({ success: true, suggestions });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId)
      .select("-password") // Exclude password
      .populate("blockedUsers", "name username profilePicture")
      .populate("mutedConversations", "name username profilePicture");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (err) {
    console.error("Get current user error:", err);
    res.status(500).json({
      success: false,
      message: "Server error fetching user",
    });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const updates = req.body;

    // Don't allow updating these fields directly
    delete updates.password;
    delete updates.email;
    delete updates.blockedUsers;
    delete updates.mutedConversations;
    delete updates._id;
    delete updates.role;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true },
    ).select("-password");

    res.status(200).json({
      success: true,
      data: updatedUser,
      message: "Profile updated successfully",
    });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({
      success: false,
      message: "Server error updating profile",
    });
  }
};

// Get user by ID (public profile view)
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user._id;

    const user = await User.findById(id).select(
      "-password -blockedUsers -mutedConversations",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check if current user is blocked by this user
    const currentUser = await User.findById(currentUserId);
    if (currentUser.blockedUsers.includes(id)) {
      return res.status(403).json({
        success: false,
        message: "You have blocked this user",
      });
    }

    // Check if current user has blocked the requested user
    const requestedUser = await User.findById(id);
    if (requestedUser.blockedUsers.includes(currentUserId.toString())) {
      return res.status(403).json({
        success: false,
        message: "This user is not available",
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (err) {
    console.error("Get user by ID error:", err);
    res.status(500).json({
      success: false,
      message: "Server error fetching user",
    });
  }
};

// Get blocked users list
export const getBlockedUsers = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId).populate(
      "blockedUsers",
      "name username profilePicture headline",
    );

    res.status(200).json({
      success: true,
      data: user.blockedUsers || [],
    });
  } catch (err) {
    console.error("Get blocked users error:", err);
    res.status(500).json({
      success: false,
      message: "Server error fetching blocked users",
    });
  }
};

// Unblock user
export const unblockUser = async (req, res) => {
  try {
    const userId = req.user._id;
    const { blockedUserId } = req.body;

    if (!blockedUserId) {
      return res.status(400).json({
        success: false,
        message: "User ID to unblock is required",
      });
    }

    await User.findByIdAndUpdate(
      userId,
      { $pull: { blockedUsers: blockedUserId } },
      { new: true },
    );

    res.status(200).json({
      success: true,
      message: "User unblocked successfully",
    });
  } catch (err) {
    console.error("Unblock user error:", err);
    res.status(500).json({
      success: false,
      message: "Server error unblocking user",
    });
  }
};

export const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const previous = req.user.profilePicture;
    const imageUrl = await saveMedia(req, "profile");

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id, 
      { profilePicture: imageUrl },
      { new: true, runValidators: true }
    ).select("-password");
    await deleteMediaByUrl(previous, req.user._id);

    res.status(200).json({
      success: true,
      message: "Profile picture updated",
      imageUrl,
      data: updatedUser 
    });
  } catch (error) {
    console.error("Upload Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const uploadBanner = async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ message: "No file uploaded" });

    const previous = req.user.bannerImage;
    const imageUrl = await saveMedia(req, "banner");

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id, 
      { bannerImage: imageUrl },
      { new: true, runValidators: true }
    ).select("-password");
    await deleteMediaByUrl(previous, req.user._id);

    res.json({ 
      success: true, 
      message: "Banner updated", 
      imageUrl,
      data: updatedUser 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect current password" });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({ message: "Password updated successfully ✅" });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

export const uploadCertification = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Create URL for the uploaded certification
    const certUrl = await saveMedia(req, "certification");

    res.json({
      success: true,
      url: certUrl,
      filename: file.originalname,
    });
  } catch (err) {
    console.error("Certification upload error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Delete all messages where user is sender or receiver
    await Message.deleteMany({
      $or: [{ sender: userId }, { receiver: userId }],
    });

    // 2. Delete all connection records involving this user
    await Connection.deleteMany({
      $or: [{ userId }, { connectionUserId: userId }],
    });

    // 3. Remove user from blockedUsers & mutedConversations arrays of all users
    await User.updateMany(
      {},
      {
        $pull: {
          blockedUsers: userId,
          mutedConversations: userId,
        },
      },
    );

    // 4. Remove anything the user posted as a recruiter/admin, and their uploaded files
    await Post.deleteMany({ postedBy: userId });
    await Media.deleteMany({ owner: userId });

    // 5. Finally delete the user profile
    await User.findByIdAndDelete(userId);

    return res
      .status(200)
      .json({ message: "Account and related data deleted successfully" });
  } catch (error) {
    console.error("Delete Account Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
