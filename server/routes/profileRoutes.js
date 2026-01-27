import express from "express";
import { jwtAuth } from "../middleware/authMiddleware.js";
import {
  getMyProfile,
  updateMyProfile,
  getUserPublicProfile,
} from "../controllers/profileController.js";

const router = express.Router();

router.get("/me", jwtAuth, getMyProfile);
router.put("/update", jwtAuth, updateMyProfile);
router.get("/:id", jwtAuth, getUserPublicProfile);

export default router;
