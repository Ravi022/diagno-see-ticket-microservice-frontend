import { io, Socket } from "socket.io-client";
import { getToken } from "./auth";

let socket: Socket | null = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY = 1000; // Start with 1 second

export function getSocket() {
  if (typeof window === "undefined") return null;
  
  // If socket exists and is connected, return it
  if (socket && socket.connected) {
    return socket;
  }

  // If socket exists but disconnected, try to reconnect
  if (socket && !socket.connected) {
    socket.connect();
    return socket;
  }

  // Create new socket connection
  const token = getToken();
  const base =
    (process.env.NEXT_PUBLIC_API_BASE_URL || `http://${window.location.hostname}:4001`).replace(/\/$/, "");

  socket = io(base, {
    transports: ["websocket"],
    auth: token ? { token } : undefined,
    reconnection: true,
    reconnectionDelay: RECONNECT_DELAY,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
    timeout: 20000,
  });

  // Handle connection events
  socket.on("connect", () => {
    reconnectAttempts = 0;
    console.log("[Socket] Connected");
  });

  socket.on("disconnect", (reason) => {
    console.log("[Socket] Disconnected:", reason);
    // If disconnected due to server error, don't auto-reconnect
    if (reason === "io server disconnect") {
      socket = null;
    }
  });

  socket.on("connect_error", (error) => {
    reconnectAttempts++;
    console.error("[Socket] Connection error:", error.message);
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error("[Socket] Max reconnection attempts reached");
      socket = null;
    }
  });

  return socket;
}

// Cleanup function to disconnect socket when needed
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    reconnectAttempts = 0;
  }
}


