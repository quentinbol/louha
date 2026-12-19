import {
  CalendarClock,
  ChartColumn,
  FileText,
  Inbox,
  LayoutDashboard,
  type LucideIcon,
  Sparkles,
  Truck,
  Users,
} from "lucide-react";
// import { FileX2 } from "lucide-react";
import type { Role } from "@/lib/session/roles";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Sidebar entries per role. Only screens that exist are listed: no dead links. */
export const NAV: Record<Role, NavItem[]> = {
  gestionnaire: [
    { href: "/tableau-de-bord", label: "Tableau de bord", icon: LayoutDashboard },
    { href: "/boite-de-reception", label: "Boîte de réception", icon: Inbox },
    { href: "/echeances", label: "Échéances", icon: CalendarClock },
    { href: "/modeles", label: "Modèles de mails", icon: FileText },
    { href: "/clients", label: "Clients", icon: Users },
    { href: "/analytique", label: "Analytique", icon: ChartColumn },
    { href: "/assistant", label: "Assistant", icon: Sparkles },
    // Vue mise de côté (voir app/(espace)/contrats/_perdus/page.tsx) :
    // { href: "/contrats/perdus", label: "Contrats perdus", icon: FileX2 },
  ],
  technicien: [
    { href: "/technicien", label: "Ma tournée", icon: Truck },
    { href: "/assistant", label: "Assistant", icon: Sparkles },
  ],
};
