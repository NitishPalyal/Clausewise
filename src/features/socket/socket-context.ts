"use client";

import { createContext } from "react";
import type { SocketContextValue } from "./socket.types";

export const SocketContext = createContext<SocketContextValue | undefined>(
  undefined,
);
