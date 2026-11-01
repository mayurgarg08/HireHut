import { io } from "socket.io-client";
import { API_ORIGIN } from "@/lib/config";

const SOCKET_URL = API_ORIGIN;

// Create socket instance
export const socket = io(SOCKET_URL, {
  withCredentials: true,
});

export const initSocket = (userId) => {
  if (!userId) return;
  socket.emit("addUser", userId);
};
