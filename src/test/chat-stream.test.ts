import { afterEach, describe, expect, it, vi } from "vitest";
import { sendChatMessage } from "@/features/chat/api/chat-stream";
import type { ChatStreamHandlers } from "@/features/chat/api/chat-stream";

function makeHandlers(): ChatStreamHandlers {
  return {
    onProgress: vi.fn(),
    onStarted: vi.fn(),
    onComplete: vi.fn(),
  };
}

function makeStreamResponse(events: unknown[]): Response {
  const encoder = new TextEncoder();
  const body = events
    .map((event) => `data: ${JSON.stringify(event)}\n\n`)
    .join("");
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const character of body)
        controller.enqueue(encoder.encode(character));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendChatMessage", () => {
  it("parses progress, start, and completion events across chunks", async () => {
    const handlers = makeHandlers();
    const complete = {
      type: "complete",
      data: { chatId: "chat-1", response: "A complete answer", citations: [] },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        makeStreamResponse([
          {
            type: "progress",
            stage: "search",
            message: "Searching your documents…",
          },
          { type: "started", chatId: "chat-1" },
          complete,
        ]),
      ),
    );

    await sendChatMessage(
      new FormData(),
      new AbortController().signal,
      handlers,
      "fallback",
    );

    expect(handlers.onProgress).toHaveBeenCalledWith(
      "Searching your documents…",
    );
    expect(handlers.onStarted).toHaveBeenCalledWith("chat-1");
    expect(handlers.onComplete).toHaveBeenCalledWith(complete.data);
  });

  it("surfaces server-sent errors as user-facing failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        makeStreamResponse([
          {
            type: "error",
            code: "AI_SERVICE_UNAVAILABLE",
            message: "The AI service is busy.",
          },
        ]),
      ),
    );

    await expect(
      sendChatMessage(
        new FormData(),
        new AbortController().signal,
        makeHandlers(),
        "fallback",
      ),
    ).rejects.toThrow("The AI service is busy.");
  });
});
