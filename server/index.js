import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import { Server } from "socket.io";
import http from "http";
import session from "express-session";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Route imports
import userRoutes from "./routes/userRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import courseRoutes from "./routes/coursesRoutes.js";
import articlesRoutes from "./routes/articlesRoutes.js";
import competitionRoutes from "./routes/competitionRoutes.js";
import internshipRoutes from "./routes/internshipsRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import connectionRoutes from "./routes/connectionRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import passport from "./config/passport.js";
import notificationsRoutes from "./routes/notificationsRoutes.js";
import postsRoutes from "./routes/postsRoutes.js";
import { serveMedia } from "./services/media.js";

const app = express();
// Render terminates HTTPS at its proxy; trust it so req.protocol is "https" for media URLs
app.set("trust proxy", 1);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

connectDB();

const uploadDirs = [
  "uploads",
  "uploads/profile",
  "uploads/banners",
  "uploads/certifications",
];

uploadDirs.forEach((dir) => {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`Created directory: ${dir}`);
  }
});

// CLIENT_URL may be a comma-separated list; the Vite dev server is always allowed
const allowedOrigins = [
  ...(process.env.CLIENT_URL || "").split(",").map((o) => o.trim()).filter(Boolean),
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(
  session({
    secret: "google-auth-secret",
    resave: false,
    saveUninitialized: false,
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(passport.initialize());

// Routes
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/articles", articlesRoutes);
app.use("/api/competitions", competitionRoutes);
app.use("/api/internships", internshipRoutes);
app.use("/api/resume", resumeRoutes);
app.use("/api/connections", connectionRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/posts", postsRoutes);
app.get("/api/media/:id", serveMedia);

app.get("/", (req, res) => {
  res.send("HireHut API is running...");
});

app.use((err, req, res, next) => {
  console.error("Error:", err.stack);
  res.status(500).json({ message: "Server Error", error: err.message });
});

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingTimeout: 60000,
});

app.set("io", io);

// Store online users
global.onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("New socket connected:", socket.id);

  socket.on("addUser", (userId) => {
    if (userId) {
      onlineUsers.set(userId.toString(), socket.id);
      console.log("👤 User Online:", userId);

      io.emit("getOnlineUsers", Array.from(onlineUsers.keys()));
    }
  });

  // User starts typing
  socket.on("typing", ({ senderId, receiverId }) => {
    const receiverSocketId = onlineUsers.get(receiverId.toString());
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("userTyping", {
        userId: senderId,
        isTyping: true,
      });
    }
  });

  // User stops typing
  socket.on("stopTyping", ({ senderId, receiverId }) => {
    const receiverSocketId = onlineUsers.get(receiverId.toString());
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("userTyping", {
        userId: senderId,
        isTyping: false,
      });
    }
  });

  // Handle disconnect
  socket.on("disconnect", () => {
    let disconnectedUserId = null;

    // Find and remove user from online users
    for (const [userId, sockId] of onlineUsers.entries()) {
      if (sockId === socket.id) {
        disconnectedUserId = userId;
        onlineUsers.delete(userId);
        break;
      }
    }

    if (disconnectedUserId) {
      console.log("User Offline:", disconnectedUserId);
      // Broadcast updated online users
      io.emit("getOnlineUsers", Array.from(onlineUsers.keys()));
    }

    console.log("🔌 Socket Disconnected:", socket.id);
  });

  // Handle errors
  socket.on("error", (error) => {
    console.error("Socket error:", error);
  });
});

server.listen(PORT, () => {
  console.log(`HireHut API + Socket.io running on http://localhost:${PORT}`);
});

export default app;
