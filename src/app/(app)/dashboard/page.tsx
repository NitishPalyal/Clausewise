"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { ChatMessageItem } from "@/features/chat/components/chat-message";
import { ChatInput } from "@/features/chat/components/chat-input";
import { EmptyState } from "@/features/chat/components/empty-state";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useChat } from "@/features/chat/hooks/use-chat";

export default function DashboardPage() {
  const { orgId } = useAuth();
  const {
    messages,
    isSending,
    progressMessage,
    error,
    replaceMessages,
    setErrorMessage,
    sendMessage,
    stop,
  } = useChat();
  const [chatId, setChatId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to the latest message whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Reset the composer state if the active chat is deleted from the sidebar
  useEffect(() => {
    function handleChatDeleted(event: Event) {
      const deletedChatId = (event as CustomEvent<{ chatId?: string }>).detail
        ?.chatId;
      if (!deletedChatId || deletedChatId !== chatId) return;

      stop();
      setChatId(null);
      replaceMessages([]);
      setErrorMessage(null);
    }

    window.addEventListener("clausewise:chat-deleted", handleChatDeleted);
    return () => {
      window.removeEventListener("clausewise:chat-deleted", handleChatDeleted);
    };
  }, [chatId, replaceMessages, setErrorMessage, stop]);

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
      ...(chatId ? { existingChatId: chatId } : {}),
      onStarted: setChatId,
    });
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden bg-background">
      {/* ── Chat area ─────────────────────────────────────────────────────── */}
      {hasMessages ? (
        <ScrollArea className="flex-1 chat-scroll">
          <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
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
        <div className="mx-auto w-full max-w-3xl px-4 pb-2 sm:px-6">
          <p
            className="rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        </div>
      )}

      {/* ── Sticky input bar ──────────────────────────────────────────────── */}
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
