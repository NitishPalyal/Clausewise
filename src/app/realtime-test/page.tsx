"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { SocketProvider } from "@/features/socket/socket-provider";
import { useSocket } from "@/features/socket/hooks/use-socket";

type ConnectionStatus =
  | "checking-session"
  | "signed-out"
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

function RealtimeTestPanel() {
  const { isLoaded, isSignedIn } = useAuth();
  const { socket } = useSocket();

  const [socketStatus, setSocketStatus] =
    useState<ConnectionStatus>("connecting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const status: ConnectionStatus = !isLoaded
    ? "checking-session"
    : !isSignedIn
      ? "signed-out"
      : !socket
        ? "connecting"
        : socket.connected
          ? "connected"
          : socketStatus;

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !socket) return;

    const onConnect = () => {
      setSocketStatus("connected");
      setErrorMessage(null);
    };

    const onDisconnect = () => {
      setSocketStatus("disconnected");
    };

    const onConnectError = (error: Error) => {
      setSocketStatus("error");
      console.error("Socket.IO connection failed:", error);
      setErrorMessage(
        "Unable to connect to the real-time service. Please try again later.",
      );
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
    };
  }, [isLoaded, isSignedIn, socket]);

  return (
    <main style={{ padding: "24px", maxWidth: "600px", margin: "40px auto" }}>
      <h1>Socket.IO Connection Test</h1>

      <p>
        Status: <strong>{status}</strong>
      </p>

      {errorMessage && <p>Connection error: {errorMessage}</p>}
    </main>
  );
}

export default function RealtimeTestPage() {
  return (
    <SocketProvider>
      <RealtimeTestPanel />
    </SocketProvider>
  );
}
