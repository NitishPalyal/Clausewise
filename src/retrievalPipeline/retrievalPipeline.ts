import { parseCitations } from "./citations/citations.ts";
import type { Citation } from "./citations/citations.types.ts";
import { embedQuery } from "./embedding/embedding.ts";
import { generateResponse } from "./generation/generation.ts";
import type { GenerationResult } from "./generation/generation.types.ts";
import { rerankVectors } from "./rerank/rerank.ts";
import { rewriteStandalone } from "./rewrite/rewrite.ts";
import { vectorSearch } from "./vectorSearch/vectorSearch.ts";
import * as MessageRepo from "../repository/message/message.repository.ts";
import { throwIfAborted } from "../lib/abort.ts";
import type { ChatProgressStage } from "../types/chat-stream.ts";

export interface RetrievalPipelineOptions {
  signal?: AbortSignal;
  onProgress?: (
    stage: ChatProgressStage,
    message: string,
  ) => void | Promise<void>;
}

const PROGRESS_MESSAGES: Record<ChatProgressStage, string> = {
  preparing: "Preparing your conversation…",
  "saving-message": "Saving your question…",
  history: "Reading the conversation…",
  rewrite: "Understanding your question…",
  embedding: "Creating a document search query…",
  search: "Searching your documents…",
  rerank: "Ranking relevant sections…",
  generation: "Writing an answer…",
  citations: "Matching citations…",
};

/** Rewrites follow-ups, retrieves and ranks tenant documents, then builds cited output. */
export async function retrievalPipeline(
  question: string,
  tenantId: string,
  chatId: string,
  options: RetrievalPipelineOptions = {},
): Promise<{ response: GenerationResult; citations: Citation[] }> {
  const { signal, onProgress } = options;
  const progress = async (stage: ChatProgressStage) => {
    await onProgress?.(stage, PROGRESS_MESSAGES[stage]);
  };

  throwIfAborted(signal);
  await progress("history");
  const chatHistory = await MessageRepo.fetchHistory(chatId);
  throwIfAborted(signal);

  await progress("rewrite");
  const searchQuestion = await rewriteStandalone(
    chatHistory,
    question,
    undefined,
    signal,
  );
  throwIfAborted(signal);

  await progress("embedding");
  const queryEmbedding = await embedQuery(searchQuestion, undefined, signal);
  throwIfAborted(signal);

  await progress("search");
  const candidatesChunks = await vectorSearch(queryEmbedding, tenantId);
  throwIfAborted(signal);

  await progress("rerank");
  const rerankedChunks = await rerankVectors(
    searchQuestion,
    candidatesChunks,
    undefined,
    signal,
  );
  throwIfAborted(signal);

  await progress("generation");
  const response = await generateResponse(
    question,
    rerankedChunks,
    chatHistory,
    {
      ...(signal ? { signal } : {}),
    },
  );
  throwIfAborted(signal);

  await progress("citations");
  const citations = parseCitations(response.rawCitations, rerankedChunks);
  return { response, citations };
}
