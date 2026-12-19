import type { ConversationSummary } from "@/lib/api/assistant";

export interface HistoryGroup {
  label: string;
  conversations: ConversationSummary[];
}

const daysAgo = (date: Date, now: Date) => {
  const midnight = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return (midnight(now) - midnight(date)) / 86_400_000;
};

const labelOf = (days: number) => {
  if (days <= 0) return "Aujourd'hui";
  if (days === 1) return "Hier";
  return days <= 7 ? "7 derniers jours" : "Plus ancien";
};

/** Splits the list by calendar day of the last message, keeping its order (latest first). */
export function groupByAge(conversations: ConversationSummary[], now: Date): HistoryGroup[] {
  const groups: HistoryGroup[] = [];
  for (const conversation of conversations) {
    const label = labelOf(daysAgo(new Date(conversation.lastMessageAt), now));
    const last = groups.at(-1);
    if (last?.label === label) last.conversations.push(conversation);
    else groups.push({ label, conversations: [conversation] });
  }
  return groups;
}
