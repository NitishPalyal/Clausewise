import type { Content } from "@google/genai";
import { gemini } from "../../lib/ai.config.ts";
import { GENERATION_MODEL } from "../../shared/variable.ts";
import { generationResponseSchema } from "./generation.schema.ts";
import type { RankedChunk } from "../rerank/rerank.types.ts";
import type { ChatTurn, GenerationResult } from "./generation.types.ts";
import { throwIfAborted } from "../../lib/abort.ts";

const SYSTEM_INSTRUCTION =
  "You are a compliance assistant answering questions about a company's manufacturing SOPs, " +
  "using only the passages provided for this turn. Conversation history is given for context " +
  "(to understand follow-ups and earlier topics), but your answer and citations must be grounded " +
  "only in the current passages, never in facts recalled from earlier turns alone. If the current " +
  "passages don't contain the answer, say so plainly instead of guessing. After any sentence that " +
  'uses a specific passage, insert a bracketed number like [1]. In "citations", map each bracket ' +
  "number to the index of the passage it came from, using only indices from the current passage list.";

function buildPassagesPrompt(question: string, chunks: RankedChunk[]): string {
  const passages = chunks.map((c, i) => `[${i}] ${c.text}`).join("\n\n");
  return `Question: ${question}\n\nPassages:\n${passages}`;
}

export function toGeminiContents(
  history: ChatTurn[],
  latestPrompt: string,
): Content[] {
  // Gemini uses "model" for assistant turns; the database stores them as "ai".
  const historyContents: Content[] = history.map((turn) => ({
    role: turn.role === "ai" ? "model" : "user",
    parts: [{ text: turn.content }],
  }));
  return [
    ...historyContents,
    { role: "user", parts: [{ text: latestPrompt }] },
  ];
}

function parseGenerationResult(json: string): GenerationResult {
  const parsed: unknown = JSON.parse(json);
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("Gemini returned an invalid structured response");
  }

  const value = parsed as Record<string, unknown>;
  if (typeof value.answer !== "string" || !Array.isArray(value.citations)) {
    throw new Error("Gemini returned an invalid structured response");
  }

  const rawCitations = value.citations.map((citation) => {
    if (typeof citation !== "object" || citation === null) {
      throw new Error("Gemini returned an invalid citation mapping");
    }
    const mapping = citation as Record<string, unknown>;
    if (
      typeof mapping.marker !== "number" ||
      !Number.isInteger(mapping.marker) ||
      typeof mapping.chunkIndex !== "number" ||
      !Number.isInteger(mapping.chunkIndex)
    ) {
      throw new Error("Gemini returned an invalid citation mapping");
    }
    return {
      marker: mapping.marker,
      chunkIndex: mapping.chunkIndex,
    };
  });

  return { answer: value.answer, rawCitations };
}

export interface GenerateResponseOptions {
  signal?: AbortSignal;
}

/** Builds an answer from current retrieved passages and the earlier conversation context. */
export async function generateResponse(
  question: string,
  chunks: RankedChunk[],
  history: ChatTurn[] = [],
  options: GenerateResponseOptions = {},
): Promise<GenerationResult> {
  const { signal } = options;
  const prompt = buildPassagesPrompt(question, chunks);
  const contents = toGeminiContents(history, prompt);

  throwIfAborted(signal);
  const response = await gemini.models.generateContent({
    model: GENERATION_MODEL,
    contents,
    config: {
      ...(signal ? { abortSignal: signal } : {}),
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: generationResponseSchema,
    },
  });

  throwIfAborted(signal);
  return parseGenerationResult(response.text ?? '{"answer":"","citations":[]}');
}
