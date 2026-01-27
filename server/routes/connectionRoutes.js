import express from "express";
import {
  getMyConnections,
  sendConnectionRequest,
  getReceivedRequests,
  acceptConnectionRequest,
  rejectConnectionRequest,
  removeConnection,
  addConnection,
  getSentRequests
} from "../controllers/connectionController.js";

import { jwtAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/me", jwtAuth, getMyConnections);
router.post("/add", jwtAuth, addConnection);
router.post("/send", jwtAuth, sendConnectionRequest);
router.get("/sent", jwtAuth, getSentRequests);
router.get("/received", jwtAuth, getReceivedRequests);
router.post("/accept/:id", jwtAuth, acceptConnectionRequest);
router.post("/reject/:id", jwtAuth, rejectConnectionRequest);
router.delete("/remove", jwtAuth, removeConnection);

export default router;


