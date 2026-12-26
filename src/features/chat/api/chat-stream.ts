import type { Citation } from "@/types/chat-types";
import {
  fetchApiResponse,
  readApiResponse,
  UserFacingApiError,
} from "@/lib/api-response";

export interface ChatGenerationStatus {
  id: string;
  status: "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED";
  currentStage: string | null;
  progressMessage: string | null;
  errorMessage: string | null;
  message: {
    id: string;
    content: string;
    citations: Citation[] | null;
    timestamp: string;
  } | null;
}

export async function sendChatMessage(
  formData: FormData,
): Promise<{ chatId: string; generationId: string }> {
  let response: Response;
  try {
    response = await fetch("/api/chat/sendMessage", {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new UserFacingApiError(
      "Unable to connect to ClauseWise. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    await readApiResponse<unknown>(response, "We couldn't send your question.");
    throw new UserFacingApiError("We couldn't send your question.");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new UserFacingApiError("We couldn't send your question.");
  }

  if (
    typeof result !== "object" ||
    result === null ||
    !("chatId" in result) ||
    typeof result.chatId !== "string" ||
    !("generationId" in result) ||
    typeof result.generationId !== "string"
  ) {
    throw new UserFacingApiError("We couldn't send your question.");
  }

  return { chatId: result.chatId, generationId: result.generationId };
}

export async function getChatGeneration(chatId: string) {
  const result = await fetchApiResponse<{
    generation: ChatGenerationStatus | null;
  }>(
    `/api/chat/generationStatus?chatId=${encodeURIComponent(chatId)}`,
    {},
    "We couldn't check the answer status.",
  );

  return result.data.generation;
}
