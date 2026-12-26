/**
 * (app)/layout.tsx
 * Authenticated application shell.
 *
 * All routes inside (app)/ require a signed-in Clerk session.
 * The auth() redirect is handled here so every child page is
 * automatically protected without repeating the check.
 *
 * Layout: shadcn SidebarProvider wraps the whole shell.
 *   - <AppSidebar />  — persistent left nav (collapses to icons on narrow)
 *   - <Topbar />      — sticky top bar with page title + actions
 *   - {children}      — page content
 */

import { requireAuthPage } from "@/lib/helper/pageAuth.helper";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { ChatSidebar } from "@/features/chat/components/chat-sidebar";
import { OrgGateScreen } from "@/components/org-gate/org-gate-screen";
import { Topbar } from "@/components/layout/topbar";
import { DocumentUploadProvider } from "@/features/documents/components/document-upload-provider";
import { SocketProvider } from "@/features/socket/socket-provider";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  /*
   * Auth guard — if the user is not signed in, Clerk sends them to /sign-in.
   * This is the only auth logic in this file; everything else is UI.
   */
  const { orgId } = await requireAuthPage();
  if (!orgId) return <OrgGateScreen />;

  return (
    <SocketProvider>
      <DocumentUploadProvider>
        <SidebarProvider defaultOpen>
          <ChatSidebar />

          {/* Main content area */}
          <SidebarInset className="flex min-h-screen flex-col bg-background">
            {/*
             * Topbar title is static here; individual pages can replace it
             * via a future slot mechanism or layout-level context if needed.
             * For now, dashboard overrides the visual title inside its own UI.
             */}
            <Topbar
              title="Ask your documents"
              subtitle="Answers with the source in view"
            />

            {/* Page content */}
            <main
              id="main-content"
              className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background"
            >
              {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
      </DocumentUploadProvider>
    </SocketProvider>
  );
}
