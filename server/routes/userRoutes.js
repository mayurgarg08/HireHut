import express from "express";
import {
  registerUser,
  loginUser,
  updateUserProfile,
  getUserProfile,
  getSuggestedUsers,
  getCurrentUser,
  updateProfile,
  getUserById,
  getBlockedUsers,
  unblockUser,
  deleteAccount,
  uploadBanner,
  uploadCertification,
} from "../controllers/userController.js";
import { protect, jwtAuth } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/upload.js";
import path from "path";
import multer from "multer";
import {
  uploadProfilePicture,
  changePassword,
} from "../controllers/userController.js";

const router = express.Router();

// Files are kept in memory and saved to MongoDB (see services/media.js);
// Render's free tier wipes the local disk on every restart.
const storage = multer.memoryStorage();

const multerUpload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images and PDFs
    const allowedTypes = /jpeg|jpg|png|gif|webp|pdf/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase(),
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only images and PDFs are allowed"));
    }
  },
});

// Auth routes
router.post("/register", registerUser);
router.post("/login", loginUser);

router.get("/me", jwtAuth, getCurrentUser);
router.get("/profile", jwtAuth, getUserProfile);
router.put("/profile/update", jwtAuth, updateUserProfile);
router.put("/update", jwtAuth, updateProfile);

router.get("/blocked/list", jwtAuth, getBlockedUsers);
router.post("/unblock", jwtAuth, unblockUser);

router.post(
  "/upload-profile-picture",
  jwtAuth,
  multerUpload.single("profilePicture"),
  uploadProfilePicture,
);
router.post("/change-password", jwtAuth, changePassword);
router.delete("/delete-account", jwtAuth, deleteAccount);
router.post(
  "/upload-banner",
  jwtAuth,
  multerUpload.single("bannerImage"),
  uploadBanner,
);
router.post(
  "/upload-certification",
  jwtAuth,
  multerUpload.single("certification"),
  uploadCertification,
);
router.get("/suggestions", jwtAuth, getSuggestedUsers);

router.get("/:id", jwtAuth, getUserById);

export default router;
