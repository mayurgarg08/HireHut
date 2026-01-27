import express from "express";
import { jwtAuth } from "../middleware/authMiddleware.js";
import { 
  sendMessage, 
  getChatMessages,
  getConversations,
  markAsRead,
  markAsUnread,
  getUnreadCount,
  deleteConversation,
  blockUser,
  muteConversation,
  unmuteConversation,
  removeConnection
} from "../controllers/messageController.js";

const router = express.Router();

router.post("/send", jwtAuth, sendMessage);
router.get("/chat/:id", jwtAuth, getChatMessages);
router.get("/conversations", jwtAuth, getConversations);
router.post("/mark-read", jwtAuth, markAsRead);
router.post("/mark-unread", jwtAuth, markAsUnread);
router.get("/unread-count", jwtAuth, getUnreadCount);
router.delete("/conversation", jwtAuth, deleteConversation);
router.post("/block-user", jwtAuth, blockUser);
router.post("/mute", jwtAuth, muteConversation);
router.post("/unmute", jwtAuth, unmuteConversation);
router.delete("/remove", jwtAuth, removeConnection);

export default router;