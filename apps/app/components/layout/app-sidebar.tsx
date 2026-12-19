"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { ROLES, type Role } from "@/lib/session/roles";
import type { SessionUser } from "@/lib/session/session";
import { Brand } from "./brand";
import { NAV } from "./nav";
import { SidebarUser } from "./sidebar-user";

export function AppSidebar({ role, user }: { role: Role; user: SessionUser }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader className="px-3 pt-4 pb-3">
        <Link
          href={ROLES[role].home}
          onClick={() => setOpenMobile(false)}
          className="rounded-md px-2.5 py-1"
        >
          <Brand />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-3 py-1">
          <nav aria-label="Navigation principale">
            <SidebarMenu className="gap-0.5">
              {NAV[role].map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      className="h-9 gap-2.5 px-2.5 text-sm text-sidebar-foreground data-[active=true]:bg-accent data-[active=true]:text-accent-foreground"
                    >
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpenMobile(false)}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <SidebarUser user={user} roleLabel={ROLES[role].label} />
      </SidebarFooter>
    </Sidebar>
  );
}
