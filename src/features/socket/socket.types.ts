import type { Socket } from "socket.io-client";

export type SocketConnectionStatus =
  "connecting" | "connected" | "disconnected" | "error";

export interface SocketContextValue {
  socket: Socket | null;
  status: SocketConnectionStatus;
}
