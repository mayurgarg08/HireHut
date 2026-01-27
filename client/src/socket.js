import { io } from "socket.io-client";

// Your backend URL
const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Create socket instance
export const socket = io(SOCKET_URL, {
  withCredentials: true,
});

export const initSocket = (userId) => {
  if (!userId) return;
  socket.emit("addUser", userId);
};
