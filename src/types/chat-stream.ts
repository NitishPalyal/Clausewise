import type { Citation } from "@/types/chat-types";

export type ChatProgressStage =
  | "preparing"
  | "saving-message"
  | "history"
  | "rewrite"
  | "embedding"
  | "search"
  | "rerank"
  | "generation"
  | "citations";

export type ChatStreamEvent =
  | { type: "progress"; stage: ChatProgressStage; message: string }
  | { type: "started"; chatId: string }
  | {
      type: "complete";
      data: { chatId: string; response: string; citations: Citation[] };
    }
  | { type: "error"; code: string; message: string };
