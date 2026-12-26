import { Queue } from "bullmq";
import configKeys from "@/config/config.keys";
import { connection } from "@/shared/connection";
import type {
  ChatGenerationJobData,
  DocumentProcessingJobData,
} from "@/shared/types";

const globalForQueue = globalThis as unknown as {
  documentQueue: Queue;
  chatGenerationQueue: Queue;
};

// Reuse the queue instance during development reloads.
export const documentQueue =
  globalForQueue.documentQueue ??
  new Queue("document-processing", { connection: connection });

if (configKeys.NODE_ENV !== "production") {
  globalForQueue.documentQueue = documentQueue;
}

// Keep chat work in its own queue so a browser disconnect cannot stop a reply.
export const chatGenerationQueue =
  globalForQueue.chatGenerationQueue ??
  new Queue("chat-generation", { connection: connection });

if (configKeys.NODE_ENV !== "production") {
  globalForQueue.chatGenerationQueue = chatGenerationQueue;
}

export async function enqueueDocumentProcessing(
  data: DocumentProcessingJobData,
) {
  await documentQueue.add("process", data);
}

export async function enqueueChatGeneration(data: ChatGenerationJobData) {
  // A failed generation already asks the user to try again; retrying could save a duplicate answer.
  await chatGenerationQueue.add("generate", data, { attempts: 1 });
}
