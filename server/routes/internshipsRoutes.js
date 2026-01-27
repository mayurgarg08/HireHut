import express from "express";
import { getInternships, createInternship, applyToInternship } from "../controllers/internshipsController.js";
import { jwtAuth } from "../middleware/authMiddleware.js";

const router = express.Router();
router.get("/", getInternships);
router.post("/", createInternship); 
router.post("/apply", jwtAuth, applyToInternship);

export default router;
