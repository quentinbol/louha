const relative = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto", style: "short" });

/** "à l'instant", "il y a 5 min", "il y a 2 h", "hier" */
export const ago = (iso: string, now = Date.now()) => {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return relative.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  return hours < 24
    ? relative.format(-hours, "hour")
    : relative.format(-Math.floor(hours / 24), "day");
};
