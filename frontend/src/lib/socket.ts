import { io } from "socket.io-client";

export const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:4000"
).replace(/\/$/, "");

export const socket = io(API_URL, {
  withCredentials: true,
  transports: ["websocket"],
  reconnection: true,
});
