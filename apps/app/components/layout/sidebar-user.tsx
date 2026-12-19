import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/session/actions";
import type { SessionUser } from "@/lib/session/session";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

export function SidebarUser({ user, roleLabel }: { user: SessionUser; roleLabel: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2.5 px-2.5 py-1.5" title={user.email}>
        <span
          aria-hidden
          className="grid size-[30px] shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-sidebar-foreground"
        >
          {initials(user.name)}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13.5px] font-medium text-foreground">
            {user.name}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{roleLabel}</span>
        </span>
      </div>
      <form action={signOut}>
        <Button
          type="submit"
          variant="ghost"
          size="sm"
          className="w-full justify-start px-2.5 font-normal text-muted-foreground"
        >
          <LogOut />
          Se déconnecter
        </Button>
      </form>
    </div>
  );
}
