import express from "express";
import { getCompetitions } from "../controllers/competitionsController.js";

const router = express.Router();
router.get("/", getCompetitions);
export default router;
