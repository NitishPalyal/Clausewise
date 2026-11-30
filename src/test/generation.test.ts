import { afterEach, describe, it, expect, vi } from "vitest";
import {
  generateResponse,
  toGeminiContents,
} from "@/retrievalPipeline/generation/generation.ts";
import type { ChatTurn } from "@/retrievalPipeline/generation/generation.types.ts";

const { generateContentMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
}));

vi.mock("@/lib/ai.config.ts", () => ({
  gemini: { models: { generateContent: generateContentMock } },
}));

afterEach(() => {
  generateContentMock.mockReset();
});

describe("toGeminiContents", () => {
  it("produces just the new prompt, as a user turn, when there is no history", () => {
    const result = toGeminiContents([], "Question: What torque for M8 bolts?");
    expect(result).toEqual([
      {
        role: "user",
        parts: [{ text: "Question: What torque for M8 bolts?" }],
      },
    ]);
  });

  it("translates the stored 'ai' role to Gemini's 'model' role, and keeps order intact", () => {
    const history: ChatTurn[] = [
      { role: "user", content: "What torque should I use for M8 bolts?" },
      {
        role: "ai",
        content: "Torque M8 bolts to 24 Nm using a calibrated wrench [1].",
      },
    ];
    const result = toGeminiContents(history, "Question: What about M10?");
    expect(result.map((c) => c.role)).toEqual(["user", "model", "user"]);
    expect(result[1]).toEqual({
      role: "model",
      parts: [
        { text: "Torque M8 bolts to 24 Nm using a calibrated wrench [1]." },
      ],
    });
  });
});

describe("generateResponse", () => {
  it("parses the complete structured answer and passes the cancellation signal", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        answer: "Use the torque listed in the SOP [1].",
        citations: [{ marker: 1, chunkIndex: 0 }],
      }),
    });
    const signal = new AbortController().signal;

    await expect(
      generateResponse("What torque should I use?", [], [], { signal }),
    ).resolves.toEqual({
      answer: "Use the torque listed in the SOP [1].",
      rawCitations: [{ marker: 1, chunkIndex: 0 }],
    });
    expect(generateContentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          abortSignal: signal,
          responseMimeType: "application/json",
        }),
      }),
    );
  });
});
