import { Worker } from "bullmq";
import { connection } from "./documentProcessing.connection.ts";
import { prisma } from "../lib/prisma.ts";
import { retrievalPipeline } from "../../../src/retrievalPipeline/retrievalPipeline.ts";
import type { ChatProgressStage } from "../../../src/types/chat-stream.ts";
import { publishChatReplyReady } from "../../../src/lib/redis/chatNotification.ts";

interface ChatGenerationJobData {
  chatId: string;
  generationId: string;
  message: string;
  tenantId: string;
  userId: string;
}

export const CHAT_GENERATION_QUEUE_NAME = "chat-generation";

/** Runs the RAG pipeline away from the browser request and saves each visible stage. */
export const chatGenerationWorker = new Worker<ChatGenerationJobData>(
  CHAT_GENERATION_QUEUE_NAME,
  async (job) => {
    const { chatId, generationId, message, tenantId } = job.data;

    await prisma.chatGeneration.update({
      where: { id: generationId },
      data: { status: "PROCESSING", errorMessage: null },
    });

    try {
      const { response, citations } = await retrievalPipeline(
        message,
        tenantId,
        chatId,
        {
          // The pipeline waits for each database update before moving to the next stage.
          onProgress: async (
            currentStage: ChatProgressStage,
            progressMessage,
          ) => {
            await prisma.chatGeneration.update({
              where: { id: generationId },
              data: { currentStage, progressMessage },
            });
          },
        },
      );

      const savedMessage = await prisma.message.create({
        data: {
          chatId,
          role: "ai",
          content: response.answer,
          citations: citations.map((citation) => ({
            marker: citation.marker,
            sectionPath: citation.sectionPath,
            pageStart: citation.pageStart,
            pageEnd: citation.pageEnd,
            documentTitle: citation.documentTitle,
            versionNumber: citation.versionNumber,
          })),
        },
        select: { id: true },
      });

      await prisma.chatGeneration.update({
        where: { id: generationId },
        data: {
          status: "COMPLETED",
          messageId: savedMessage.id,
          errorMessage: null,
        },
      });

      try {
        await publishChatReplyReady({ userId: job.data.userId, chatId });
      } catch (error) {
        // The saved answer should still count as complete if live refresh fails.
        console.error("Failed to publish chat reply notification:", error);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message.slice(0, 300)
          : "We couldn't generate an answer. Please try again.";

      await prisma.chatGeneration.update({
        where: { id: generationId },
        data: { status: "FAILED", errorMessage },
      });

      throw error;
    }
  },
  {
    connection,
    concurrency: 3,
  },
);

chatGenerationWorker.on("failed", (job, error) => {
  console.error("Chat generation job failed:", job?.id, error);
});
