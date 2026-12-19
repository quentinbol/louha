import { connection } from "next/server";
import { NewChatProvider } from "@/components/assistant/new-chat";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Brand } from "@/components/layout/brand";
import { NotificationBell } from "@/components/notifications/notification-bell";
import {
  FadeOnOpen,
  NotificationsProvider,
} from "@/components/notifications/notifications-provider";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  await connection(); // the lists read their filters from the URL: render per request, not at build

  return (
    <SidebarProvider>
      <NewChatProvider>
        <NotificationsProvider>
          <FadeOnOpen>
            <AppSidebar />
          </FadeOnOpen>
          <SidebarInset className="bg-background">
            {/* Pages have no header: on mobile, this bar opens the sidebar. */}
            <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur md:hidden">
              <SidebarTrigger className="-ml-1.5 text-muted-foreground" />
              <Brand />
              <NotificationBell className="ml-auto" />
            </header>
            {/* Opening a notification: the page fades while its card moves into the chat. */}
            <FadeOnOpen>
              <div className="flex min-w-0 flex-1 flex-col">{children}</div>
            </FadeOnOpen>
          </SidebarInset>
        </NotificationsProvider>
      </NewChatProvider>
    </SidebarProvider>
  );
}
