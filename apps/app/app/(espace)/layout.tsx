import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Brand } from "@/components/layout/brand";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { currentRole, currentUser } from "@/lib/session/session";

/** Signed-in area: the API confirms the token, then the sidebar and pages of the role. */
export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const [user, role] = await Promise.all([currentUser(), currentRole()]);
  if (!user || !role) redirect("/connexion");

  return (
    <SidebarProvider>
      <AppSidebar role={role} user={user} />
      <SidebarInset className="bg-background">
        {/* Pages have no header: on mobile, this bar opens the sidebar. */}
        <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur md:hidden">
          <SidebarTrigger className="-ml-1.5 text-muted-foreground" />
          <Brand />
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
