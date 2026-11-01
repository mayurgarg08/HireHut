import express from "express";
import {
  getManagedPosts,
  getPostStats,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  trackClick,
  getUsers,
  updateUserRole,
} from "../controllers/postsController.js";
import { jwtAuth, optionalAuth, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();
const staff = [jwtAuth, requireRole("recruiter", "admin")];
const admin = [jwtAuth, requireRole("admin")];

router.get("/manage", ...staff, getManagedPosts);
router.get("/stats", ...staff, getPostStats);
router.post("/", ...staff, createPost);
router.put("/:id", ...staff, updatePost);
router.delete("/:id", ...staff, deletePost);

router.get("/admin/users", ...admin, getUsers);
router.patch("/admin/users/:id/role", ...admin, updateUserRole);

router.post("/:id/click", trackClick);
router.get("/:id", optionalAuth, getPostById);

export default router;
