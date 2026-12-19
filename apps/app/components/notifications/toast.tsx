"use client";

import { cn } from "cn";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useState, ViewTransition } from "react";
import { Button } from "@/components/ui/button";

const SHOWN_MS = 10_000;

const PLACE =
  "fixed inset-x-3 top-14 z-50 rounded-2xl border bg-popover shadow-lg duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-4 md:inset-x-auto md:top-auto md:right-5 md:bottom-5 md:motion-safe:slide-in-from-bottom-6";

/** Stays as long as it is shown, for something in progress. */
export function ProgressToast({ children }: { children: ReactNode }) {
  return (
    <div role="status" className={cn(PLACE, "flex items-center gap-2.5 py-2 pr-4 pl-2.5")}>
      {children}
    </div>
  );
}

interface ToastProps {
  heading: string;
  tone?: "primary" | "danger";
  onDismiss: () => void;
  children: ReactNode;
}

/** Leaves by itself, except while it is read or reached with the keyboard. */
export function Toast({ heading, tone = "primary", onDismiss, children }: ToastProps) {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) return;
    const timer = setTimeout(onDismiss, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [held, onDismiss]);

  return (
    <ViewTransition exit="toast-exit" default="none">
      <div
        role="status"
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
        className={cn(PLACE, "p-1.5 md:w-96")}
      >
        <div className="flex items-center justify-between pr-0.5 pl-2.5">
          <p
            className={cn(
              "text-xs font-medium",
              tone === "danger" ? "text-danger" : "text-primary",
            )}
          >
            {heading}
          </p>
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-7 text-muted-foreground"
            aria-label="Fermer la notification"
            onClick={onDismiss}
          >
            <X className="size-3.5" />
          </Button>
        </div>
        {children}
      </div>
    </ViewTransition>
  );
}
