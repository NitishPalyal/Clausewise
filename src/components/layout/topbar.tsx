"use client";

/**
 * topbar.tsx
 * Top navigation bar for the authenticated app shell.
 * Contains: mobile menu trigger, page title, global actions.
 */

import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { DarkModeToggle } from "@/components/layout/dark-mode-toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { HelpCircle } from "lucide-react";

interface TopbarProps {
  /** Page title shown in the top bar */
  title: string;
  /** Optional subtitle */
  subtitle?: string;
}

export function Topbar({ title, subtitle }: TopbarProps) {
  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card/90 backdrop-blur-sm px-4 sm:px-6">
      {/* Mobile / collapse trigger */}
      <SidebarTrigger
        id="sidebar-trigger"
        className="-ml-1.5 h-8 w-8 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="Toggle navigation"
      />

      <Separator orientation="vertical" className="h-4 bg-border" />

      {/* Page title */}
      <div className="flex min-w-0 items-baseline gap-2.5">
        <h1 className="truncate text-[13px] font-semibold tracking-[-0.01em] text-foreground leading-none">
          {title}
        </h1>
        {subtitle && (
          <p className="hidden truncate text-xs text-muted-foreground sm:block">
            {subtitle}
          </p>
        )}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Actions */}
      <div className="flex items-center gap-1">
        {/* Help — links to docs placeholder */}
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                id="help-button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Help and documentation"
                onClick={() => {
                  /* TODO: open help centre / documentation modal */
                }}
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
              </Button>
            }
          />
          <TooltipContent side="bottom">Help</TooltipContent>
        </Tooltip>

        <DarkModeToggle />
      </div>
    </header>
  );
}
