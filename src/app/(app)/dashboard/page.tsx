"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { ChatMessageItem } from "@/components/dashboard/chat-message";
import { ChatInput } from "@/components/dashboard/chat-input";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ChatMessage } from "@/types/chat-types";
import { getUserFacingErrorMessage } from "@/lib/api-response";
import { sendChatMessage } from "@/lib/chat-stream";

// Simple ID generator — not crypto, just for UI keys
let _msgCounter = 10;
function newId() {
  return `msg-${++_msgCounter}`;
}

export default function DashboardPage() {
  const { orgId } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [progressMessage, setProgressMessage] = useState(
    "Preparing your conversation…",
  );
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const activeAssistantId = useRef<string | null>(null);

  // Scroll to the latest message whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  const handleSend = async () => {
    const query = inputValue.trim();
    if (!query || isLoading) return;
    if (!orgId) {
      setError("Select an organization before sending a question.");
      return;
    }
    setError(null);

    const userMsg: ChatMessage = {
      id: newId(),
      role: "user",
      content: query,
      timestamp: new Date(),
    };

    const loadingId = newId();
    activeAssistantId.current = loadingId;
    const loadingMsg: ChatMessage = {
      id: loadingId,
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isLoading: true,
    };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);
    setInputValue("");
    setIsLoading(true);
    setProgressMessage("Preparing your conversation…");
    const controller = new AbortController();
    activeRequest.current = controller;

    try {
      const formData = new FormData();
      formData.set("message", query);
      formData.set("tenantId", orgId);
      if (chatId) formData.set("existingChatId", chatId);

      await sendChatMessage(
        formData,
        controller.signal,
        {
          onProgress: (progress) => {
            if (activeRequest.current !== controller) return;
            setProgressMessage(progress);
            setMessages((previous) =>
              previous.map((message) =>
                message.id === loadingId ? { ...message, progress } : message,
              ),
            );
          },
          onStarted: (startedChatId) => {
            if (activeRequest.current !== controller) return;
            setChatId(startedChatId);
            window.dispatchEvent(new Event("clausewise:chats-updated"));
          },
          onComplete: (data) => {
            if (activeRequest.current !== controller) return;
            setChatId(data.chatId);
            setMessages((previous) =>
              previous.map((message) =>
                message.id === loadingId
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
      setMessages((previous) =>
        previous.filter((message) => message.id !== loadingId),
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
        setIsLoading(false);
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
    setIsLoading(false);
    setProgressMessage("Preparing your conversation…");
    setMessages((previous) =>
      previous.filter((message) => message.id !== assistantId),
    );
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col flex-1 h-full overflow-hidden">
      {/* ── Chat area ─────────────────────────────────────────────────────── */}
      {hasMessages ? (
        <ScrollArea className="flex-1 chat-scroll">
          <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">
            {messages.map((message) => (
              <ChatMessageItem key={message.id} message={message} />
            ))}
            {/* Scroll anchor */}
            <div ref={bottomRef} aria-hidden="true" />
          </div>
        </ScrollArea>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <EmptyState />
        </div>
      )}

      {error && (
        <p className="px-4 py-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {/* ── Sticky input bar ──────────────────────────────────────────────── */}
      <ChatInput
        value={inputValue}
        onChange={setInputValue}
        onSend={handleSend}
        onStop={handleStop}
        isLoading={isLoading}
        progressMessage={progressMessage}
        tenantId={orgId ?? null}
      />
    </div>
  );
}
