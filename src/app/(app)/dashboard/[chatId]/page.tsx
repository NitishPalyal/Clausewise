"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useParams } from "next/navigation";
import { ChatInput } from "@/features/chat/components/chat-input";
import { ChatMessageItem } from "@/features/chat/components/chat-message";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ChatMessage } from "@/types/chat-types";
import { useSocket } from "@/features/socket/hooks/use-socket";
import {
  fetchApiResponse,
  getUserFacingErrorMessage,
} from "@/lib/api-response";
import { useChat } from "@/features/chat/hooks/use-chat";

export default function ChatPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const { orgId } = useAuth();
  const { socket } = useSocket();
  const {
    messages,
    isSending,
    progressMessage,
    error,
    replaceMessages,
    setErrorMessage,
    sendMessage,
    stop,
  } = useChat(chatId);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMessages() {
      setIsLoading(true);
      setErrorMessage(null);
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

        replaceMessages(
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
        setErrorMessage(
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
  }, [chatId, replaceMessages, setErrorMessage]);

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

        replaceMessages(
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
  }, [socket, chatId, replaceMessages]);

  const handleSend = () => {
    const query = inputValue.trim();
    if (!query || isSending) return;
    if (!orgId) {
      setErrorMessage("Select an organization before sending a question.");
      return;
    }
    setInputValue("");
    void sendMessage({
      message: query,
      tenantId: orgId,
      existingChatId: chatId,
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <ScrollArea className="flex-1 chat-scroll">
        <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
          {isLoading && (
            <p
              className="border-l-2 border-border pl-3 text-sm text-muted-foreground"
              role="status"
            >
              Loading conversation…
            </p>
          )}
          {messages.map((message) => (
            <ChatMessageItem key={message.id} message={message} />
          ))}
          {error && (
            <p
              className="rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          )}
        </div>
      </ScrollArea>
      <ChatInput
        value={inputValue}
        onChange={setInputValue}
        onSend={handleSend}
        onStop={stop}
        isLoading={isSending}
        progressMessage={progressMessage}
        tenantId={orgId ?? null}
      />
    </div>
  );
}
