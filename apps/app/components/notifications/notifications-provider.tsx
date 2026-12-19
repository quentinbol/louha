"use client";

import { usePathname, useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ViewTransition,
} from "react";
import { CONVERSATION_PARAM } from "@/components/assistant/new-chat";
import { Orb } from "@/components/assistant/orb";
import {
  type ConversationSummary,
  useListConversationsQuery,
  usePrefetchConversation,
} from "@/lib/api/assistant";
import { NotificationCard } from "./notification-card";
import { ProgressToast, Toast } from "./toast";
import { useWatchedRuns, type WatchedRun } from "./use-watched-runs";

const POLL_MS = 20_000;
/** Loaded ahead, so that opening one shows its messages at once. */
const MAX_PREFETCHED = 5;

interface Notifications {
  /** Conversations an automation started and the visitor has not opened, latest first. */
  unread: ConversationSummary[];
  dismissArrival: () => void;
  /** A notification was clicked, and its conversation is not on screen yet. */
  opening: boolean;
  startOpening: () => void;
  /** Follows a run started by hand, to announce how it ends. */
  watchRun: (run: WatchedRun) => void;
}

const NotificationsContext = createContext<Notifications | null>(null);

/** Watches for new conversations from the automations, and announces each one once. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { data, refetch } = useListConversationsQuery(undefined, {
    pollingInterval: POLL_MS,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
  });
  const pathname = usePathname();
  const openId = useSearchParams().get(CONVERSATION_PARAM);
  const [opening, setOpening] = useState(false);
  const prefetch = usePrefetchConversation();
  const [arrival, setArrival] = useState<ConversationSummary | null>(null);
  /** Null until the first list: what was already waiting is for the bell, not for a toast. */
  const known = useRef<Set<string> | null>(null);

  const [failed, setFailed] = useState<WatchedRun | null>(null);
  const onEnd = useCallback(
    (run: WatchedRun, succeeded: boolean) => (succeeded ? void refetch() : setFailed(run)),
    [refetch],
  );
  const { runs, watchRun } = useWatchedRuns(onEnd);

  const unread = useMemo(
    () => (data ?? []).filter((item) => item.unread && item.id !== openId),
    [data, openId],
  );

  useEffect(() => {
    if (!data) return;
    const waiting = data.filter((item) => item.unread);
    for (const { id } of waiting.slice(0, MAX_PREFETCHED)) prefetch(id);
    const fresh = known.current && waiting.find(({ id }) => !known.current?.has(id));
    known.current = new Set([...(known.current ?? []), ...waiting.map(({ id }) => id)]);
    if (fresh) setArrival(fresh);
  }, [data, prefetch]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new address means it is open
  useEffect(() => setOpening(false), [pathname, openId]);

  const startOpening = useCallback(() => setOpening(true), []);
  // In a transition, so that the toast leaves with its animation.
  const dismissArrival = useCallback(() => startTransition(() => setArrival(null)), []);
  const dismissFailure = useCallback(() => startTransition(() => setFailed(null)), []);
  const value = useMemo(
    () => ({ unread, dismissArrival, opening, startOpening, watchRun }),
    [unread, dismissArrival, opening, startOpening, watchRun],
  );
  // Opened from anywhere else meanwhile: nothing left to announce.
  const announced = unread.find(({ id }) => id === arrival?.id);

  return (
    <NotificationsContext value={value}>
      {children}
      {/* One at a time, in the same corner. */}
      {failed ? (
        <Toast key={failed.name} heading={failed.title} tone="danger" onDismiss={dismissFailure}>
          <p className="px-2.5 pt-0.5 pb-2 text-[13px]">
            Le passage a échoué. Ouvrez-le dans le calendrier pour en savoir plus.
          </p>
        </Toast>
      ) : announced ? (
        <Toast
          key={announced.id}
          heading="L'Assistant a préparé votre réponse"
          onDismiss={dismissArrival}
        >
          <NotificationCard conversation={announced} />
        </Toast>
      ) : (
        runs.length > 0 && (
          <ProgressToast>
            <Orb state="composing" size={28} />
            <p className="min-w-0 truncate text-[13px] font-medium">
              {runs.length > 1 ? `${runs.length} automatisations` : runs[0].title} en cours…
            </p>
          </ProgressToast>
        )
      )}
    </NotificationsContext>
  );
}

/** Fades what it contains when a notification opens, behind the card moving into the chat. */
export function FadeOnOpen({ children }: { children: ReactNode }) {
  const { opening } = useNotifications();
  return (
    <ViewTransition update={opening ? "page-swap" : "none"} default="none">
      {children}
    </ViewTransition>
  );
}

export function useNotifications() {
  const value = useContext(NotificationsContext);
  if (!value) throw new Error("useNotifications needs NotificationsProvider");
  return value;
}
