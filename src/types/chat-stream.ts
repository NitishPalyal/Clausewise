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
