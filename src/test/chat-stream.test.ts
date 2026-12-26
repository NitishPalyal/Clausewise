import { afterEach, describe, expect, it, vi } from "vitest";
import { sendChatMessage } from "@/features/chat/api/chat-stream";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendChatMessage", () => {
  it("returns the chat and generation ids from the queued response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ chatId: "chat-1", generationId: "gen-1" }),
        {
          headers: { "Content-Type": "application/json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendChatMessage(new FormData())).resolves.toEqual({
      chatId: "chat-1",
      generationId: "gen-1",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/chat/sendMessage",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("surfaces API errors as user-facing failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            message: "The AI service is busy.",
            data: null,
            error: { code: "AI_SERVICE_UNAVAILABLE" },
          }),
          { status: 503, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    await expect(sendChatMessage(new FormData())).rejects.toThrow(
      "Our AI service is busy right now. Please try again in a moment.",
    );
  });
});
