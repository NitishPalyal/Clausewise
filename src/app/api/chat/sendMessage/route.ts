import { errorResponse } from "@/lib/helper/errorResponse.helper";
import { sendMessageSchema } from "@/schema/chatApi.schema";
import { generateChatName } from "@/service/chat.service";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import * as ChatRepo from "@/repository/chat/chat.repository";
import * as MessageRepo from "@/repository/message/message.repository";
import { retrievalPipeline } from "@/retrievalPipeline/retrievalPipeline";
import type { Citation } from "@/retrievalPipeline/citations/citations.types";
import { publishChatReplyReady } from "@/lib/redis/chatNotification";
import { prisma } from "@/lib/prisma";
import { isAiServiceUnavailable } from "@/lib/ai-errors";
import { isAbortError, throwIfAborted } from "@/lib/abort";
import { chatMessageRateLimiter, checkRateLimit } from "@/lib/rate-limit";
import type { ChatProgressStage, ChatStreamEvent } from "@/types/chat-stream";

const encoder = new TextEncoder();

function encodeEvent(event: ChatStreamEvent): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

function getStreamError(
  error: unknown,
): Extract<ChatStreamEvent, { type: "error" }> {
  if (isAiServiceUnavailable(error)) {
    return {
      type: "error",
      code: "AI_SERVICE_UNAVAILABLE",
      message:
        "Our AI service is busy right now. Please try again in a moment.",
    };
  }

  return {
    type: "error",
    code: "CHAT_SEND_FAILED",
    message:
      "We couldn't send your message right now. Please try again shortly.",
  };
}

async function generateAndSaveReply(
  userId: string,
  message: string,
  tenantId: string,
  existingChatId: string | undefined,
  signal: AbortSignal,
  emit: (event: ChatStreamEvent) => void,
): Promise<{
  chatId: string;
  response: string;
  citations: Citation[];
}> {
  let chatId = existingChatId;
  let newlyCreatedChatId: string | undefined;
  let userMessageSaved = false;

  try {
    if (!chatId) {
      emit({
        type: "progress",
        stage: "preparing",
        message: "Preparing your conversation…",
      });
      const title = await generateChatName(message, signal);
      throwIfAborted(signal);
      chatId = await ChatRepo.createChat(userId, title);
      newlyCreatedChatId = chatId;
    }

    throwIfAborted(signal);
    emit({
      type: "progress",
      stage: "saving-message",
      message: "Saving your question…",
    });
    await MessageRepo.createMessage(chatId, "user", message);
    userMessageSaved = true;
    emit({ type: "started", chatId });

    const { response, citations } = await retrievalPipeline(
      message,
      tenantId,
      chatId,
      {
        signal,
        onProgress: (stage: ChatProgressStage, progressMessage: string) =>
          emit({ type: "progress", stage, message: progressMessage }),
      },
    );
    throwIfAborted(signal);

    // Persist only after the structured Gemini response and citation mapping are complete.
    await MessageRepo.createMessage(chatId, "ai", response.answer, citations);
    throwIfAborted(signal);

    try {
      await publishChatReplyReady({ userId, chatId });
    } catch (error) {
      // The AI response is already saved, so notification failure must not fail the reply.
      console.error("Failed to publish chat reply notification:", error);
    }

    return { chatId, response: response.answer, citations };
  } catch (error) {
    if (
      (signal.aborted || isAbortError(error)) &&
      newlyCreatedChatId &&
      !userMessageSaved
    ) {
      try {
        await ChatRepo.deleteChat(newlyCreatedChatId, userId);
      } catch (cleanupError) {
        console.error(
          "Failed to remove an empty cancelled chat:",
          cleanupError,
        );
      }
    }
    throw error;
  }
}

/** Saves the user's message, streams retrieval progress and the answer, then saves citations. */
export async function POST(request: NextRequest) {
  const abortController = new AbortController();
  const abortFromRequest = () => abortController.abort(request.signal.reason);
  const signal = abortController.signal;
  const cleanupRequestListener = () =>
    request.signal.removeEventListener("abort", abortFromRequest);

  if (request.signal.aborted) {
    abortFromRequest();
  } else {
    request.signal.addEventListener("abort", abortFromRequest, { once: true });
  }

  const respond = (response: NextResponse) => {
    cleanupRequestListener();
    return response;
  };

  try {
    throwIfAborted(signal);
    const { userId, orgId, orgRole } = await auth();
    throwIfAborted(signal);
    if (!userId) {
      return respond(errorResponse("Unauthorized", "UNAUTHORIZED", 401));
    }

    const rateLimitResponse = await checkRateLimit(
      chatMessageRateLimiter,
      userId,
    );
    throwIfAborted(signal);
    if (rateLimitResponse) return respond(rateLimitResponse);

    const formData = await request.formData();
    throwIfAborted(signal);
    const result = sendMessageSchema.safeParse({
      message: formData.get("message"),
      existingChatId: formData.get("existingChatId") ?? undefined,
      tenantId: formData.get("tenantId"),
    });
    if (!result.success) {
      return respond(
        errorResponse("Invalid request data", "INVALID_REQUEST_DATA", 400),
      );
    }

    const { message, existingChatId, tenantId } = result.data;
    if (!orgId || orgId !== tenantId) {
      return respond(
        errorResponse(
          "Select the organization you want to use for this chat.",
          "FORBIDDEN",
          403,
        ),
      );
    }

    const localUser = await prisma.user.findUnique({
      where: { clerkUserId: userId },
      select: { tenantId: true },
    });
    throwIfAborted(signal);

    if (!localUser) {
      const localTenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { id: true },
      });
      throwIfAborted(signal);

      if (!localTenant) {
        return respond(
          errorResponse(
            "The selected organization is not available yet. Try again shortly.",
            "TENANT_NOT_FOUND",
            404,
          ),
        );
      }

      const clerkUser = await currentUser();
      throwIfAborted(signal);
      const email =
        clerkUser?.primaryEmailAddress?.emailAddress ??
        clerkUser?.emailAddresses[0]?.emailAddress;

      if (!email) {
        return respond(
          errorResponse(
            "Your account needs an email address before you can start a chat.",
            "USER_EMAIL_REQUIRED",
            409,
          ),
        );
      }

      const syncedUser = await prisma.user.upsert({
        where: { clerkUserId: userId },
        update: {},
        create: {
          clerkUserId: userId,
          email,
          tenantId,
          role: orgRole === "org:admin" ? "MANAGER" : "MEMBER",
        },
        select: { tenantId: true },
      });
      throwIfAborted(signal);

      if (syncedUser.tenantId !== tenantId) {
        return respond(
          errorResponse(
            "You don't have access to the selected organization.",
            "FORBIDDEN",
            403,
          ),
        );
      }
    } else if (localUser.tenantId !== tenantId) {
      return respond(
        errorResponse(
          "You don't have access to the selected organization.",
          "FORBIDDEN",
          403,
        ),
      );
    }

    if (existingChatId) {
      const chat = await ChatRepo.findChat(existingChatId, userId);
      throwIfAborted(signal);
      if (!chat) {
        return respond(errorResponse("Chat not found", "CHAT_NOT_FOUND", 404));
      }
    }

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let closed = false;
        const emit = (event: ChatStreamEvent) => {
          if (signal.aborted || closed) return;
          try {
            controller.enqueue(encodeEvent(event));
          } catch {
            abortController.abort(
              new DOMException("The client disconnected.", "AbortError"),
            );
          }
        };

        void generateAndSaveReply(
          userId,
          message,
          tenantId,
          existingChatId,
          signal,
          emit,
        )
          .then((data) => {
            emit({ type: "complete", data });
          })
          .catch((error: unknown) => {
            if (signal.aborted || isAbortError(error)) return;
            if (isAiServiceUnavailable(error)) {
              console.error(
                "Chat AI service is temporarily unavailable",
                error,
              );
            } else {
              console.error("Chat message API failed", error);
            }
            emit(getStreamError(error));
          })
          .finally(() => {
            closed = true;
            try {
              controller.close();
            } catch {
              // The client may already have cancelled the stream.
            }
            cleanupRequestListener();
          });
      },
      cancel() {
        if (!signal.aborted) {
          abortController.abort(
            new DOMException("The client disconnected.", "AbortError"),
          );
        }
        cleanupRequestListener();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    cleanupRequestListener();
    if (signal.aborted || isAbortError(error)) {
      return new Response(null, { status: 499 });
    }

    if (isAiServiceUnavailable(error)) {
      console.error("Chat AI service is temporarily unavailable", error);
      return errorResponse(
        "Our AI service is busy right now. Please try again in a moment.",
        "AI_SERVICE_UNAVAILABLE",
        503,
      );
    }

    console.error("Chat message API failed", error);
    return errorResponse(
      "We couldn't send your message right now. Please try again shortly.",
      "CHAT_SEND_FAILED",
      500,
    );
  }
}
