"use client";

import { CalendarClock } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatWhen, isFuture, parisNow, schedulePresets } from "./schedule";

interface ScheduleMenuProps {
  disabled: boolean;
  onSchedule: (when: string) => void;
}

/** When to send: a usual moment in one click, or any date. */
export function ScheduleMenu({ disabled, onSchedule }: ScheduleMenuProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState("");

  const choose = (when: string) => {
    setOpen(false);
    onSchedule(when);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>
          <CalendarClock />
          Programmer
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Programmer l'envoi">
        {schedulePresets().map(({ label, when }) => (
          <button
            key={when}
            type="button"
            onClick={() => choose(when)}
            className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-sm hover:bg-muted"
          >
            {label}
            <span className="text-xs text-muted-foreground tabular-nums">{formatWhen(when)}</span>
          </button>
        ))}
        <div className="mt-1.5 flex flex-col gap-2 border-t px-2.5 pt-2.5 pb-1.5">
          <label htmlFor={id} className="text-xs text-muted-foreground">
            Autre date (heure de Paris)
          </label>
          <Input
            id={id}
            type="datetime-local"
            min={parisNow()}
            value={custom}
            onChange={({ target }) => setCustom(target.value)}
            className="h-8 text-sm"
          />
          <Button size="sm" disabled={!isFuture(custom)} onClick={() => choose(custom)}>
            Programmer l'envoi
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
