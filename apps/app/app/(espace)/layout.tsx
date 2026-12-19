import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { currentRole, currentUser } from "@/lib/session/session";

/** Signed-in area: the API confirms the token, then the sidebar and pages of the role. */
export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const [user, role] = await Promise.all([currentUser(), currentRole()]);
  if (!user || !role) redirect("/connexion");

  return (
    <SidebarProvider>
      <AppSidebar role={role} user={user} />
      <SidebarInset className="bg-background">{children}</SidebarInset>
    </SidebarProvider>
  );
}
