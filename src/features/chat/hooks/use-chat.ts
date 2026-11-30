"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getUserFacingErrorMessage } from "@/lib/api-response";
import type { ChatMessage } from "@/types/chat-types";
import { sendChatMessage } from "../api/chat-stream";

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

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [progressMessage, setProgressMessage] = useState(INITIAL_PROGRESS);
  const [error, setError] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const activeAssistantId = useRef<string | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  const replaceMessages = useCallback((nextMessages: ChatMessage[]) => {
    setMessages(nextMessages);
  }, []);

  const setErrorMessage = useCallback((message: string | null) => {
    setError(message);
  }, []);

  const sendMessage = useCallback(
    async ({
      message,
      tenantId,
      existingChatId,
      onStarted,
    }: SendChatMessageInput): Promise<void> => {
      const query = message.trim();
      if (!query || activeRequest.current) return;

      setError(null);
      const userMessage: ChatMessage = {
        id: createMessageId("user"),
        role: "user",
        content: query,
        timestamp: new Date(),
      };
      const assistantId = createMessageId("assistant");
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
        isLoading: true,
      };
      const controller = new AbortController();

      activeAssistantId.current = assistantId;
      activeRequest.current = controller;
      setMessages((current) => [...current, userMessage, assistantMessage]);
      setIsSending(true);
      setProgressMessage(INITIAL_PROGRESS);

      const formData = new FormData();
      formData.set("message", query);
      formData.set("tenantId", tenantId);
      if (existingChatId) formData.set("existingChatId", existingChatId);

      try {
        await sendChatMessage(
          formData,
          controller.signal,
          {
            onProgress: (progress) => {
              if (activeRequest.current !== controller) return;
              setProgressMessage(progress);
              setMessages((current) =>
                current.map((item) =>
                  item.id === assistantId ? { ...item, progress } : item,
                ),
              );
            },
            onStarted: (chatId) => {
              if (activeRequest.current !== controller) return;
              onStarted?.(chatId);
              window.dispatchEvent(new Event("clausewise:chats-updated"));
            },
            onComplete: (data) => {
              if (activeRequest.current !== controller) return;
              setMessages((current) =>
                current.map((item) =>
                  item.id === assistantId
                    ? {
                        ...item,
                        content: data.response,
                        citations: data.citations,
                        timestamp: new Date(),
                        isLoading: false,
                        progress: "",
                      }
                    : item,
                ),
              );
            },
          },
          "We couldn't send your question.",
        );
      } catch (sendError) {
        if (controller.signal.aborted) return;
        setMessages((current) =>
          current.filter((item) => item.id !== assistantId),
        );
        setError(
          getUserFacingErrorMessage(
            sendError,
            "We couldn't send your question. Please try again.",
          ),
        );
      } finally {
        if (activeRequest.current === controller) {
          activeRequest.current = null;
          activeAssistantId.current = null;
          setIsSending(false);
          setProgressMessage(INITIAL_PROGRESS);
        }
      }
    },
    [],
  );

  const stop = useCallback(() => {
    const controller = activeRequest.current;
    if (!controller) return;

    const assistantId = activeAssistantId.current;
    controller.abort();
    activeRequest.current = null;
    activeAssistantId.current = null;
    setIsSending(false);
    setProgressMessage(INITIAL_PROGRESS);
    setMessages((current) =>
      current.filter((message) => message.id !== assistantId),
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
