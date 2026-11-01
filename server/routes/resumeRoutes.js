import express from "express";
import { jwtAuth } from "../middleware/authMiddleware.js";
import {
  createOrUpdateResume,
  getMyResumes,
  getResumeById,
  deleteResume,
  downloadResume,
  renderResume,
} from "../controllers/resumeController.js";

const router = express.Router();

router.post("/", jwtAuth, createOrUpdateResume);
router.post("/pdf", jwtAuth, renderResume);
router.get("/me", jwtAuth, getMyResumes);
router.get("/download/:id", jwtAuth, downloadResume); // file download endpoint
router.get("/:id", jwtAuth, getResumeById);
router.delete("/:id", jwtAuth, deleteResume);

export default router;
