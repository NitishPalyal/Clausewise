"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useParams } from "next/navigation";
import { ChatInput } from "@/components/dashboard/chat-input";
import { ChatMessageItem } from "@/components/dashboard/chat-message";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ChatMessage } from "@/types/chat-types";
import { useSocket } from "../../../../../socket/socketProvider";
import {
  fetchApiResponse,
  getUserFacingErrorMessage,
} from "@/lib/api-response";
import { sendChatMessage } from "@/lib/chat-stream";

export default function ChatPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const { orgId } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [progressMessage, setProgressMessage] = useState(
    "Preparing your conversation…",
  );
  const [error, setError] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const activeAssistantId = useRef<string | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMessages() {
      setIsLoading(true);
      setError(null);
      try {
        const result = await fetchApiResponse<{
          messages: {
            id: string;
            role: string;
            content: string;
            timestamp: string;
            citations?: NonNullable<ChatMessage["citations"]> | null;
          }[];
        }>(
          `/api/chat/getMessages?chatId=${encodeURIComponent(chatId)}`,
          { signal: controller.signal },
          "We couldn't load this conversation.",
        );

        setMessages(
          result.data.messages.map((message) => ({
            id: message.id,
            role: message.role === "user" ? "user" : "assistant",
            content: message.content,
            timestamp: new Date(message.timestamp),
            ...(message.citations?.length
              ? { citations: message.citations }
              : {}),
          })),
        );
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === "AbortError") {
          return;
        }
        setError(
          getUserFacingErrorMessage(
            loadError,
            "We couldn't load this conversation. Please try again.",
          ),
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadMessages();
    return () => controller.abort();
  }, [chatId]);

  useEffect(() => {
    if (!socket) return;

    async function handleChatReplyReady(payload: { chatId?: unknown }) {
      // Ignore notifications belonging to other conversations.
      if (payload?.chatId !== chatId) return;

      try {
        const result = await fetchApiResponse<{
          messages: {
            id: string;
            role: string;
            content: string;
            timestamp: string;
            citations?: NonNullable<ChatMessage["citations"]> | null;
          }[];
        }>(
          `/api/chat/getMessages?chatId=${encodeURIComponent(chatId)}`,
          {},
          "We couldn't refresh this conversation.",
        );

        setMessages(
          result.data.messages.map((message) => ({
            id: message.id,
            role: message.role === "user" ? "user" : "assistant",
            content: message.content,
            timestamp: new Date(message.timestamp),
            ...(message.citations?.length
              ? { citations: message.citations }
              : {}),
          })),
        );
      } catch (error) {
        console.error("Failed to refresh chat messages:", error);
      }
    }

    socket.on("chat:reply-ready", handleChatReplyReady);

    return () => {
      socket.off("chat:reply-ready", handleChatReplyReady);
    };
  }, [socket, chatId]);

  const handleSend = async () => {
    const query = inputValue.trim();
    if (!query || isSending) return;
    if (!orgId) {
      setError("Select an organization before sending a question.");
      return;
    }
    setError(null);

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: query,
      timestamp: new Date(),
    };
    const loadingMessage: ChatMessage = {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isLoading: true,
    };

    activeAssistantId.current = loadingMessage.id;
    setMessages((current) => [...current, userMessage, loadingMessage]);
    setInputValue("");
    setIsSending(true);
    setProgressMessage("Preparing your conversation…");
    const controller = new AbortController();
    activeRequest.current = controller;

    try {
      const formData = new FormData();
      formData.set("message", query);
      formData.set("existingChatId", chatId);
      formData.set("tenantId", orgId);

      await sendChatMessage(
        formData,
        controller.signal,
        {
          onProgress: (progress) => {
            if (activeRequest.current !== controller) return;
            setProgressMessage(progress);
            setMessages((current) =>
              current.map((message) =>
                message.id === loadingMessage.id
                  ? { ...message, progress }
                  : message,
              ),
            );
          },
          onStarted: () => {
            if (activeRequest.current !== controller) return;
            window.dispatchEvent(new Event("clausewise:chats-updated"));
          },
          onComplete: (data) => {
            if (activeRequest.current !== controller) return;
            setMessages((current) =>
              current.map((message) =>
                message.id === loadingMessage.id
                  ? {
                      ...message,
                      content: data.response,
                      citations: data.citations,
                      timestamp: new Date(),
                      isLoading: false,
                      progress: "",
                    }
                  : message,
              ),
            );
          },
        },
        "We couldn't send your question.",
      );
    } catch (sendError) {
      if (controller.signal.aborted) return;
      setMessages((current) =>
        current.filter((message) => message.id !== loadingMessage.id),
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
        setProgressMessage("Preparing your conversation…");
      }
    }
  };

  const handleStop = () => {
    const controller = activeRequest.current;
    if (!controller) return;
    const assistantId = activeAssistantId.current;
    controller.abort();
    activeRequest.current = null;
    activeAssistantId.current = null;
    setIsSending(false);
    setProgressMessage("Preparing your conversation…");
    setMessages((current) =>
      current.filter((message) => message.id !== assistantId),
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ScrollArea className="flex-1">
        <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
          {isLoading && (
            <p className="text-sm text-muted-foreground" role="status">
              Loading chat…
            </p>
          )}
          {messages.map((message) => (
            <ChatMessageItem key={message.id} message={message} />
          ))}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>
      </ScrollArea>
      <ChatInput
        value={inputValue}
        onChange={setInputValue}
        onSend={handleSend}
        onStop={handleStop}
        isLoading={isSending}
        progressMessage={progressMessage}
        tenantId={orgId ?? null}
      />
    </div>
  );
}
