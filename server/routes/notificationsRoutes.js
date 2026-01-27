import express from "express";
import {
  getNotifications,
  markNotificationAsRead,
} from "../controllers/notificationsController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.get("/", protect, getNotifications);

router.patch("/:notificationId/read", protect, markNotificationAsRead);

export default router;