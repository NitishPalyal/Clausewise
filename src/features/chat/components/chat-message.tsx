"use client";

/**
 * chat-message.tsx
 * Renders a single message in the conversation (user or assistant).
 * The assistant message includes a citation list beneath the answer.
 */

import { SearchCode, Loader2 } from "lucide-react";
import { CitationList } from "@/features/chat/components/citation-list";
import { AssistantMessageContent } from "@/features/chat/components/assistant-message-content";
import type { ChatMessage } from "@/types/chat-types";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: ChatMessage;
}

export function ChatMessageItem({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  if (message.isLoading && !message.content) {
    return (
      <div
        className="flex items-center gap-3 border-l-2 border-brand-amber/70 bg-citation-bg/60 px-4 py-3 text-sm text-foreground/80"
        role="status"
        aria-live="polite"
      >
        <Loader2
          className="size-4 shrink-0 animate-spin text-primary"
          aria-hidden="true"
        />
        <span>{message.progress ?? "Preparing your answer…"}</span>
      </div>
    );
  }

  if (isUser) {
    return (
      <article
        className="flex w-full justify-end"
        aria-label="Your question"
      >
        <div className="flex max-w-[85%] flex-col items-end gap-1.5 sm:max-w-[78%]">
          <div className="flex items-center gap-2 px-0.5 text-[11px] text-muted-foreground">
            <span className="font-medium uppercase tracking-[0.06em]">You</span>
            <span aria-hidden="true">·</span>
            <time
              className="tabular-nums"
              dateTime={message.timestamp.toISOString()}
              aria-label={`Sent at ${message.timestamp.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`}
            >
              {message.timestamp.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          </div>
          <div className="rounded-lg border border-border bg-secondary/75 px-4 py-2.5 text-[14.5px] leading-6 text-foreground">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "w-full border-b border-border/80 pb-8 last:border-b-0 last:pb-0",
      )}
      aria-label="ClauseWise answer"
    >
      {/* ── Author header ─────────────────────────────────────────────────── */}
      <div className="mb-3.5 flex items-center gap-2.5">
        <span
          className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"
          aria-hidden="true"
        >
          <SearchCode className="size-3.5" />
        </span>
        <span className="text-[13px] font-semibold tracking-[-0.01em] text-foreground">
          ClauseWise
        </span>
        <span className="text-muted-foreground/60" aria-hidden="true">
          ·
        </span>
        <time
          className="font-mono text-[11px] tabular-nums text-muted-foreground"
          dateTime={message.timestamp.toISOString()}
          aria-label={`Sent at ${message.timestamp.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`}
        >
          {message.timestamp.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </time>
      </div>

      {/* ── Answer body ───────────────────────────────────────────────────── */}
      <div className="pl-0 sm:pl-8.5">
        <AssistantMessageContent
          content={message.content}
          citations={message.citations ?? []}
        />

        {/* ── Citations ──────────────────────────────────────────────────── */}
        {message.citations && message.citations.length > 0 && (
          <CitationList citations={message.citations} />
        )}
      </div>
    </article>
  );
}
