"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getUserFacingErrorMessage } from "@/lib/api-response";
import type { ChatMessage } from "@/types/chat-types";
import {
  getChatGeneration,
  sendChatMessage,
  type ChatGenerationStatus,
} from "../api/chat-stream";

const INITIAL_PROGRESS = "Preparing your conversation…";

let messageCounter = 0;

function createMessageId(role: ChatMessage["role"]): string {
  messageCounter += 1;
  return `${role}-${Date.now()}-${messageCounter}`;
}

interface SendChatMessageInput {
  message: string;
  tenantId: string;
  existingChatId?: string;
  onStarted?: (chatId: string) => void;
}

interface ActivePoll {
  cancelled: boolean;
  assistantId: string;
}

function waitForNextPoll(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 2000));
}

export function useChat(existingChatId?: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [progressMessage, setProgressMessage] = useState(INITIAL_PROGRESS);
  const [error, setError] = useState<string | null>(null);
  const activePoll = useRef<ActivePoll | null>(null);
  const trackedAssistantId = useRef<string | null>(null);

  const replaceMessages = useCallback((nextMessages: ChatMessage[]) => {
    // The history request can finish after the status request, so keep its loading answer too.
    setMessages((current) => {
      const tracked = current.find(
        (message) => message.id === trackedAssistantId.current,
      );
      if (
        !tracked ||
        nextMessages.some((message) => message.id === tracked.id)
      ) {
        return nextMessages;
      }
      return [...nextMessages, tracked];
    });
  }, []);

  const setErrorMessage = useCallback((message: string | null) => {
    setError(message);
  }, []);

  const updateProgress = useCallback((poll: ActivePoll, message: string) => {
    if (activePoll.current !== poll || poll.cancelled) return;
    setProgressMessage(message);
    setMessages((current) =>
      current.map((item) =>
        item.id === poll.assistantId ? { ...item, progress: message } : item,
      ),
    );
  }, []);

  const finishPoll = useCallback((poll: ActivePoll) => {
    if (activePoll.current !== poll) return;
    activePoll.current = null;
    setIsSending(false);
    setProgressMessage(INITIAL_PROGRESS);
  }, []);

  const applyGenerationStatus = useCallback(
    (poll: ActivePoll, generation: ChatGenerationStatus) => {
      if (
        generation.status === "QUEUED" ||
        generation.status === "PROCESSING"
      ) {
        updateProgress(poll, generation.progressMessage ?? INITIAL_PROGRESS);
        return false;
      }

      if (generation.status === "COMPLETED" && generation.message) {
        const answer: ChatMessage = {
          id: generation.message.id,
          role: "assistant",
          content: generation.message.content,
          timestamp: new Date(generation.message.timestamp),
          citations: generation.message.citations ?? [],
          isLoading: false,
          progress: "",
        };
        trackedAssistantId.current = answer.id;
        setMessages((current) => {
          const index = current.findIndex(
            (item) => item.id === poll.assistantId || item.id === answer.id,
          );
          if (index === -1) return [...current, answer];
          return current.map((item, itemIndex) =>
            itemIndex === index ? answer : item,
          );
        });
      } else {
        setMessages((current) =>
          current.filter((item) => item.id !== poll.assistantId),
        );
        if (generation.status === "FAILED") {
          setError(
            generation.errorMessage ||
              "We couldn't generate an answer. Please try again.",
          );
        }
      }

      finishPoll(poll);
      return true;
    },
    [finishPoll, updateProgress],
  );

  const pollGeneration = useCallback(
    async (chatId: string, generationId: string, poll: ActivePoll) => {
      while (!poll.cancelled && activePoll.current === poll) {
        try {
          const generation = await getChatGeneration(chatId);
          if (poll.cancelled || activePoll.current !== poll) return;

          if (generation?.id === generationId) {
            const finished = applyGenerationStatus(poll, generation);
            if (finished) return;
          }
        } catch (pollError) {
          if (poll.cancelled || activePoll.current !== poll) return;
          setError(
            getUserFacingErrorMessage(
              pollError,
              "We couldn't check the answer status. Please try again.",
            ),
          );
          setMessages((current) =>
            current.filter((item) => item.id !== poll.assistantId),
          );
          finishPoll(poll);
          return;
        }

        await waitForNextPoll();
      }
    },
    [applyGenerationStatus, finishPoll],
  );

  useEffect(() => {
    if (!existingChatId) return;
    const chatId = existingChatId;
    let cancelled = false;

    async function resumeActiveGeneration() {
      try {
        const generation = await getChatGeneration(chatId);
        if (
          cancelled ||
          !generation ||
          (generation.status !== "QUEUED" && generation.status !== "PROCESSING")
        ) {
          return;
        }

        const assistantId = createMessageId("assistant");
        const poll: ActivePoll = { cancelled: false, assistantId };
        if (activePoll.current) activePoll.current.cancelled = true;
        activePoll.current = poll;
        trackedAssistantId.current = assistantId;
        setMessages((current) => [
          ...current,
          {
            id: assistantId,
            role: "assistant",
            content: "",
            timestamp: new Date(),
            isLoading: true,
            progress: generation.progressMessage ?? INITIAL_PROGRESS,
          },
        ]);
        setIsSending(true);
        setError(null);
        await pollGeneration(chatId, generation.id, poll);
      } catch {
        if (!cancelled) {
          setError("We couldn't check the answer status. Please try again.");
        }
      }
    }

    void resumeActiveGeneration();
    return () => {
      cancelled = true;
      if (activePoll.current) activePoll.current.cancelled = true;
    };
  }, [existingChatId, pollGeneration]);

  const sendMessage = useCallback(
    async ({
      message,
      tenantId,
      existingChatId: chatId,
      onStarted,
    }: SendChatMessageInput): Promise<void> => {
      const query = message.trim();
      if (!query || activePoll.current) return;

      setError(null);
      const userMessage: ChatMessage = {
        id: createMessageId("user"),
        role: "user",
        content: query,
        timestamp: new Date(),
      };
      const assistantId = createMessageId("assistant");
      const poll: ActivePoll = { cancelled: false, assistantId };
      activePoll.current = poll;
      trackedAssistantId.current = assistantId;
      setMessages((current) => [
        ...current,
        userMessage,
        {
          id: assistantId,
          role: "assistant",
          content: "",
          timestamp: new Date(),
          isLoading: true,
          progress: INITIAL_PROGRESS,
        },
      ]);
      setIsSending(true);
      setProgressMessage(INITIAL_PROGRESS);

      const formData = new FormData();
      formData.set("message", query);
      formData.set("tenantId", tenantId);
      if (chatId) formData.set("existingChatId", chatId);

      try {
        const started = await sendChatMessage(formData);
        if (poll.cancelled || activePoll.current !== poll) return;
        onStarted?.(started.chatId);
        window.dispatchEvent(new Event("clausewise:chats-updated"));
        await pollGeneration(started.chatId, started.generationId, poll);
      } catch (sendError) {
        if (poll.cancelled || activePoll.current !== poll) return;
        setMessages((current) =>
          current.filter((item) => item.id !== assistantId),
        );
        setError(
          getUserFacingErrorMessage(
            sendError,
            "We couldn't send your question. Please try again.",
          ),
        );
        finishPoll(poll);
      }
    },
    [finishPoll, pollGeneration],
  );

  const stop = useCallback(() => {
    const poll = activePoll.current;
    if (!poll) return;

    // This only stops the browser's updates; cancelling the background job is a follow-up.
    poll.cancelled = true;
    activePoll.current = null;
    trackedAssistantId.current = null;
    setIsSending(false);
    setProgressMessage(INITIAL_PROGRESS);
    setMessages((current) =>
      current.filter((message) => message.id !== poll.assistantId),
    );
  }, []);

  return {
    messages,
    isSending,
    progressMessage,
    error,
    replaceMessages,
    setErrorMessage,
    sendMessage,
    stop,
  };
}
