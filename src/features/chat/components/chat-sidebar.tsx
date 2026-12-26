"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  FileText,
  FolderOpen,
  Plus,
  SearchCode,
  Trash2,
} from "lucide-react";
import { OrganizationSwitcher, UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useClerkAppearance } from "@/hooks/use-clerk-appearance";
import { useSocket } from "@/features/socket/hooks/use-socket";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  fetchApiResponse,
  getUserFacingErrorMessage,
} from "@/lib/api-response";

interface ChatSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export function ChatSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const clerkAppearance = useClerkAppearance();
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { socket } = useSocket();
  const [error, setError] = useState<string | null>(null);
  const [chatToDelete, setChatToDelete] = useState<ChatSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadChats() {
      try {
        const result = await fetchApiResponse<{ chats: ChatSummary[] }>(
          "/api/chat/getChats",
          { signal: controller.signal },
          "We couldn't load your conversations.",
        );

        setChats(result.data.chats);
        setError(null);
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === "AbortError") {
          return;
        }

        setError(
          getUserFacingErrorMessage(
            loadError,
            "We couldn't load your conversations. Please try again.",
          ),
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    function handleChatReplyReady() {
      void loadChats();
    }

    void loadChats();

    window.addEventListener("clausewise:chats-updated", loadChats);
    socket?.on("chat:reply-ready", handleChatReplyReady);

    return () => {
      controller.abort();
      window.removeEventListener("clausewise:chats-updated", loadChats);
      socket?.off("chat:reply-ready", handleChatReplyReady);
    };
  }, [socket]);

  async function handleDeleteChat() {
    if (!chatToDelete || isDeleting) return;

    const deletedChatId = chatToDelete.id;
    setDeleteError("");
    setIsDeleting(true);

    try {
      await fetchApiResponse<null>(
        `/api/chat/deleteChat?chatId=${encodeURIComponent(deletedChatId)}`,
        { method: "DELETE" },
        "We couldn't delete this conversation.",
      );

      setChats((current) =>
        current.filter((chat) => chat.id !== deletedChatId),
      );
      setChatToDelete(null);
      window.dispatchEvent(new Event("clausewise:chats-updated"));
      window.dispatchEvent(
        new CustomEvent("clausewise:chat-deleted", {
          detail: { chatId: deletedChatId },
        }),
      );

      if (pathname === `/dashboard/${deletedChatId}`) {
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (deleteFailure) {
      setDeleteError(
        getUserFacingErrorMessage(
          deleteFailure,
          "We couldn't delete this conversation. Please try again.",
        ),
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="gap-3.5 px-3 py-4">
        <div className="flex items-center gap-2.5 px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <SearchCode className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-semibold leading-none tracking-[-0.015em] text-sidebar-foreground">
              ClauseWise
            </p>
            <p className="mt-1 text-[11px] leading-none text-muted-foreground">
              Compliance search
            </p>
          </div>
        </div>

        <div className="group-data-[collapsible=icon]:hidden">
          <OrganizationSwitcher
            hidePersonal
            organizationProfileProps={{ appearance: clerkAppearance }}
            appearance={{
              ...clerkAppearance,
              elements: {
                rootBox: "w-full",
                organizationSwitcherTrigger:
                  "w-full justify-between rounded-md border border-sidebar-border bg-card px-2.5 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              },
            }}
          />
        </div>

        <div className="space-y-1.5">
          <Button
            render={<Link href="/dashboard" />}
            nativeButton={false}
            className="h-9 w-full justify-start gap-2 rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground shadow-none hover:bg-primary/90 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">
              New chat
            </span>
          </Button>
          <Button
            render={<Link href="/documents" />}
            nativeButton={false}
            variant="ghost"
            className="h-9 w-full justify-start gap-2 rounded-md px-3 text-[13px] font-medium text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            <FolderOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">
              Documents
            </span>
          </Button>
        </div>
      </SidebarHeader>

      <SidebarSeparator className="mx-3 bg-sidebar-border" />

      <SidebarContent className="px-1.5 py-2">
        <SidebarGroup className="p-1.5">
          <SidebarGroupLabel className="px-2 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Recent chats
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {isLoading ? (
              <p
                className="px-2 py-3 text-xs text-muted-foreground"
                role="status"
              >
                Loading chats…
              </p>
            ) : error ? (
              <p className="px-2 py-3 text-xs leading-relaxed text-destructive" role="alert">
                {error}
              </p>
            ) : chats.length === 0 ? (
              <p className="px-2 py-3 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                No conversations yet.
              </p>
            ) : (
              <SidebarMenu className="gap-0.5">
                {chats.map((chat) => (
                  <SidebarMenuItem key={chat.id}>
                    <SidebarMenuButton
                      render={<Link href={`/dashboard/${chat.id}`} />}
                      tooltip={chat.title}
                      isActive={pathname === `/dashboard/${chat.id}`}
                      className="h-8 rounded-md pl-2 pr-8 text-[13px] text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
                    >
                      <FileText
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="truncate">{chat.title}</span>
                    </SidebarMenuButton>
                    <SidebarMenuAction
                      type="button"
                      showOnHover
                      aria-label={`Delete ${chat.title}`}
                      title="Delete chat"
                      onClick={() => {
                        setDeleteError("");
                        setChatToDelete(chat);
                      }}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:text-destructive [&>svg]:size-3.5"
                    >
                      <Trash2 aria-hidden="true" />
                    </SidebarMenuAction>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-3">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:justify-center">
          <UserButton
            userProfileProps={{ appearance: clerkAppearance }}
            appearance={{
              ...clerkAppearance,
              elements: {
                avatarBox: "size-7",
              },
            }}
          />
        </div>
      </SidebarFooter>

      <Dialog
        open={chatToDelete !== null}
        onOpenChange={(open) => {
          if (!isDeleting && !open) {
            setChatToDelete(null);
            setDeleteError("");
          }
        }}
      >
        <DialogContent
          showCloseButton={!isDeleting}
          aria-describedby="delete-chat-description"
          className="rounded-lg sm:max-w-md"
        >
          <DialogHeader>
            <span className="mb-1 flex size-9 items-center justify-center rounded-md border border-destructive/25 bg-destructive/10 text-destructive">
              <AlertTriangle className="size-4" aria-hidden="true" />
            </span>
            <DialogTitle className="text-base font-semibold tracking-[-0.015em]">
              Delete this chat?
            </DialogTitle>
            <DialogDescription
              id="delete-chat-description"
              className="text-sm leading-relaxed"
            >
              <span className="font-medium text-foreground">
                {chatToDelete?.title}
              </span>{" "}
              and its messages will be permanently deleted. This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <p
              role="alert"
              className="rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {deleteError}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => {
                setChatToDelete(null);
                setDeleteError("");
              }}
              className="rounded-md"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDeleteChat}
              className="gap-2 rounded-md"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {isDeleting ? "Deleting chat..." : "Delete permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sidebar>
  );
}
