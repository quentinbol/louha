import { connection } from "next/server";
import { NewChatProvider } from "@/components/assistant/new-chat";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Brand } from "@/components/layout/brand";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  await connection(); // the lists read their filters from the URL: render per request, not at build

  return (
    <SidebarProvider>
      <NewChatProvider>
        <AppSidebar />
        <SidebarInset className="bg-background">
          {/* Pages have no header: on mobile, this bar opens the sidebar. */}
          <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur md:hidden">
            <SidebarTrigger className="-ml-1.5 text-muted-foreground" />
            <Brand />
          </header>
          {children}
        </SidebarInset>
      </NewChatProvider>
    </SidebarProvider>
  );
}
