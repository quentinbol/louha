"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { isDay, parisClock } from "./schedule";

export type CalendarMode = "semaine" | "mois";

interface CalendarState {
  mode: CalendarMode;
  /** A day of the week or month shown; null follows today. */
  day: string | null;
}

/** View and period, read from the URL once, then kept in state and mirrored in the URL. */
export function useCalendar() {
  const searchParams = useSearchParams();
  const [state, setState] = useState<CalendarState>(() => {
    const day = searchParams.get("jour");
    return {
      mode: searchParams.get("vue") === "mois" ? "mois" : "semaine",
      day: isDay(day) ? day : null,
    };
  });

  const update = (change: Partial<CalendarState>) => {
    const next = { ...state, ...change };
    setState(next);
    const query = new URLSearchParams();
    if (next.mode === "mois") query.set("vue", "mois");
    if (next.day) query.set("jour", next.day);
    const search = query.toString();
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  };

  return [state, update] as const;
}

/** The current time, refreshed often enough for the "now" line and the statuses. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return { now, ...parisClock(now) };
}
