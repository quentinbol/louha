"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type MouseEvent, useState } from "react";
import { History } from "@/components/assistant/history";
import { ASSISTANT_PATH } from "@/components/assistant/new-chat";
import { NotificationBell } from "@/components/notifications/notification-bell";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Brand } from "./brand";
import { NAV } from "./nav";

export function AppSidebar() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  /** On the assistant, the conversations replace the menu until the visitor asks for it back. */
  const [menuWanted, setMenuWanted] = useState(false);

  // Only once the assistant is left: at the click, the conversations would flash while the next
  // page loads.
  if (menuWanted && pathname !== ASSISTANT_PATH) setMenuWanted(false);

  const followLink = (event: MouseEvent, href: string) => {
    if (href !== ASSISTANT_PATH || pathname !== ASSISTANT_PATH) return setOpenMobile(false);
    // Already there: only bring the conversations back, without leaving the open one.
    event.preventDefault();
    setMenuWanted(false);
  };

  if (pathname === ASSISTANT_PATH && !menuWanted) {
    return (
      <Sidebar>
        <History onBack={() => setMenuWanted(true)} onNavigate={() => setOpenMobile(false)} />
      </Sidebar>
    );
  }

  return (
    <Sidebar>
      <SidebarHeader className="flex-row items-center justify-between px-3 pt-4 pb-3">
        <Link
          href="/tableau-de-bord"
          onClick={(event) => followLink(event, "/tableau-de-bord")}
          className="rounded-md px-2.5 py-1"
        >
          <Brand />
        </Link>
        <NotificationBell />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-3 py-1">
          <nav aria-label="Navigation principale">
            <SidebarMenu className="gap-0.5">
              {NAV.map((item) => {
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
                        onClick={(event) => followLink(event, item.href)}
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
    </Sidebar>
  );
}
