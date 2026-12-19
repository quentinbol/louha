import { connection } from "next/server";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  await connection(); // the lists read their filters from the URL: render per request, not at build

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-background">{children}</SidebarInset>
    </SidebarProvider>
  );
}
