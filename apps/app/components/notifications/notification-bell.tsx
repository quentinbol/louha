"use client";

import NumberFlow from "@number-flow/react";
import { cn } from "cn";
import { Bell } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NotificationCard } from "./notification-card";
import { useNotifications } from "./notifications-provider";

function BellPopover({ className }: { className?: string }) {
  const { unread, dismissArrival } = useNotifications();
  const count = unread.length;
  const label = count
    ? `Notifications, ${count} non ${count > 1 ? "lues" : "lue"}`
    : "Notifications";

  return (
    // The toast leaves first: the same card must not be on screen twice.
    <Popover onOpenChange={(open) => open && dismissArrival()}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          className={cn("relative text-muted-foreground", className)}
        >
          <Bell />
          {count > 0 && (
            <span
              aria-hidden
              className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground ring-2 ring-sidebar duration-300 motion-safe:animate-in motion-safe:zoom-in-0"
            >
              <NumberFlow value={count} />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(24rem,calc(100vw-1.5rem))]">
        <h2 className="px-2.5 pt-1.5 pb-1 text-sm font-semibold">Notifications</h2>
        {count ? (
          <ul className="max-h-[60svh] overflow-y-auto">
            {unread.map((conversation) => (
              <li key={conversation.id}>
                <NotificationCard conversation={conversation} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-2.5 pb-3 text-[13px] text-muted-foreground">
            Rien de nouveau. Les réponses de vos automatisations arriveront ici.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** The answers waiting to be read. A new address closes it at once, for the card to move on. */
export function NotificationBell({ className }: { className?: string }) {
  const address = `${usePathname()}?${useSearchParams()}`;
  return <BellPopover key={address} className={className} />;
}
