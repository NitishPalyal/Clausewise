"use client";

/**
 * chat-input.tsx
 * The sticky message input bar at the bottom of the dashboard.
 *
 * Features:
 * - Textarea that auto-grows (up to 5 lines) with the message
 * - Ctrl+Enter / Cmd+Enter keyboard shortcut to send
 * - Character limit (500) with counter
 * - Document upload dialog
 * - Disabled state while the assistant is loading
 */

import { Send, Paperclip, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDocumentUpload } from "@/features/documents/hooks/use-document-upload";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const MAX_CHARS = 500;

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  isLoading: boolean;
  progressMessage?: string;
  tenantId: string | null;
  placeholder?: string;
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isLoading,
  progressMessage,
  tenantId,
  placeholder = "Ask about a clause, vendor certificate, or audit finding…",
}: ChatInputProps) {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setHasMounted(true));
  }, []);
  const openDocumentUpload = useDocumentUpload();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const charCount = value.length;
  const isOverLimit = charCount > MAX_CHARS;
  const canSend = value.trim().length > 0 && !isLoading && !isOverLimit;

  const isAttachmentDisabled = !hasMounted || !tenantId || isLoading;

  const attachmentLabel =
    !hasMounted || !tenantId
      ? "Select an organization to upload a document"
      : "Upload a document";

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+Enter or Cmd+Enter sends the message
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    // Auto-resize textarea — grow up to ~5 lines, then scroll
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  return (
    <div className="shrink-0 border-t border-border bg-background/95 px-4 py-3.5 backdrop-blur-sm sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <div
          className={cn(
            "flex items-end gap-2 rounded-lg border bg-card px-2.5 py-2 transition-colors duration-150",
            isOverLimit
              ? "border-destructive ring-1 ring-destructive/25"
              : "border-input focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15",
          )}
        >
          <span className="mb-0.5 shrink-0" title={attachmentLabel}>
            <button
              id="attach-file-button"
              type="button"
              disabled={isAttachmentDisabled}
              aria-label={attachmentLabel}
              onClick={() => {
                if (isAttachmentDisabled || !tenantId) return;

                openDocumentUpload({ tenantId });
              }}
              className="inline-flex size-8 items-center justify-center rounded-md border border-transparent bg-transparent text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45"
            >
              <Paperclip className="size-4" aria-hidden="true" />
            </button>
          </span>

          {/* Textarea */}
          <textarea
            id="chat-input"
            ref={textareaRef}
            value={value}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder={
              isLoading
                ? (progressMessage ?? "Working on your answer…")
                : placeholder
            }
            disabled={isLoading}
            rows={1}
            aria-label="Your question"
            aria-describedby="chat-input-hint"
            className={cn(
              "flex-1 resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground/80",
              "min-h-8 max-h-35 py-1.5 leading-relaxed",
              "focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
              "overflow-y-auto",
            )}
            style={{ height: "32px" }}
          />

          {/* Send button */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  id="send-message-button"
                  type="button"
                  size="icon"
                  disabled={!isLoading && !canSend}
                  onClick={isLoading ? onStop : onSend}
                  aria-label={
                    isLoading
                      ? "Stop generating"
                      : "Send question (Ctrl+Enter)"
                  }
                  className={cn(
                    "mb-0.5 size-8 shrink-0 rounded-md transition-colors duration-150",
                    isLoading || canSend
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {isLoading ? (
                    <Square
                      className="size-3.5 fill-current"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send className="size-3.5" aria-hidden="true" />
                  )}
                </Button>
              }
            />
            <TooltipContent side="top" className="text-xs">
              {isLoading ? "Stop generating" : "Send (Ctrl+Enter)"}
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Hint row: keyboard shortcut + char counter */}
        <div
          id="chat-input-hint"
          className="mt-2 flex items-center justify-between px-0.5"
        >
          <p className="text-[11px] text-muted-foreground">
            {isLoading ? (
              (progressMessage ?? "Working on your answer…")
            ) : (
              <>
                Press{" "}
                <kbd className="rounded border border-border bg-card px-1 py-0.5 font-mono text-[10px] text-foreground/75">
                  Ctrl+Enter
                </kbd>{" "}
                to send
              </>
            )}
          </p>
          <p
            className={cn(
              "font-mono text-[11px] tabular-nums",
              isOverLimit
                ? "font-semibold text-destructive"
                : charCount > MAX_CHARS * 0.85
                  ? "text-brass"
                  : "text-muted-foreground",
            )}
            aria-live="polite"
            aria-atomic="true"
          >
            {charCount}/{MAX_CHARS}
          </p>
        </div>
      </div>
    </div>
  );
}
