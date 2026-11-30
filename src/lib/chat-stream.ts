import type { ChatStreamEvent } from "@/types/chat-stream";
import type { Citation } from "@/types/chat-types";
import { readApiResponse, UserFacingApiError } from "@/lib/api-response";

export interface ChatStreamHandlers {
  onProgress: (message: string) => void;
  onStarted: (chatId: string) => void;
  onComplete: (data: {
    chatId: string;
    response: string;
    citations: Citation[];
  }) => void;
}

function isAbortError(error: unknown): error is Error {
  return error instanceof Error && error.name === "AbortError";
}

function isChatStreamEvent(value: unknown): value is ChatStreamEvent {
  if (typeof value !== "object" || value === null || !("type" in value)) {
    return false;
  }

  const event = value as Record<string, unknown>;
  if (event.type === "progress") {
    return typeof event.message === "string";
  }
  if (event.type === "started") return typeof event.chatId === "string";
  if (event.type === "error") {
    return typeof event.code === "string" && typeof event.message === "string";
  }
  if (event.type === "complete") {
    if (typeof event.data !== "object" || event.data === null) return false;
    const data = event.data as Record<string, unknown>;
    return (
      typeof data.chatId === "string" &&
      typeof data.response === "string" &&
      Array.isArray(data.citations)
    );
  }
  return false;
}

export async function sendChatMessage(
  formData: FormData,
  signal: AbortSignal,
  handlers: ChatStreamHandlers,
  fallback: string,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch("/api/chat/sendMessage", {
      method: "POST",
      body: formData,
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new UserFacingApiError(
      "Unable to connect to ClauseWise. Check your connection and try again.",
    );
  }

  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("text/event-stream")
  ) {
    await readApiResponse<unknown>(response, fallback);
    throw new UserFacingApiError(fallback);
  }

  if (!response.body) {
    throw new UserFacingApiError(fallback);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let eventData: string[] = [];
  let receivedComplete = false;

  const dispatch = () => {
    if (eventData.length === 0) return;

    const serialized = eventData.join("\n");
    eventData = [];

    let value: unknown;
    try {
      value = JSON.parse(serialized);
    } catch {
      throw new UserFacingApiError(fallback);
    }
    if (!isChatStreamEvent(value)) throw new UserFacingApiError(fallback);

    switch (value.type) {
      case "progress":
        handlers.onProgress(value.message);
        break;
      case "started":
        handlers.onStarted(value.chatId);
        break;
      case "complete":
        receivedComplete = true;
        handlers.onComplete(value.data);
        break;
      case "error":
        throw new UserFacingApiError(value.message);
    }
  };

  const processLine = (line: string) => {
    if (line === "") {
      dispatch();
      return;
    }
    if (line.startsWith("data:")) {
      const data = line.slice(5);
      eventData.push(data.startsWith(" ") ? data.slice(1) : data);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done
        ? decoder.decode()
        : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines)
        processLine(line.endsWith("\r") ? line.slice(0, -1) : line);

      if (done) {
        if (buffer)
          processLine(buffer.endsWith("\r") ? buffer.slice(0, -1) : buffer);
        dispatch();
        break;
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (!receivedComplete && !signal.aborted) {
    throw new UserFacingApiError(fallback);
  }
}
