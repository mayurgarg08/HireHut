import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL || "https://hirehut.onrender.com";

// Create socket instance
export const socket = io(SOCKET_URL, {
  withCredentials: true,
});

export const initSocket = (userId) => {
  if (!userId) return;
  socket.emit("addUser", userId);
};
