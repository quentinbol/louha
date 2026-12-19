"use client";

import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { InboxMessage } from "@/lib/api/inbox";
import { TODAY } from "@/lib/domain/calendar";
import { BRANCH_LABEL } from "@/lib/domain/contract";
import { daysBetween, formatDate } from "@/lib/format";
import { CATEGORY, renewalHref, VERDICT } from "./inbox-labels";

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

const waitingText = (days: number) => (days <= 0 ? "reçu aujourd'hui" : `depuis ${days} j`);

/** One row per unanswered message; a row opens the client page. */
export function InboxTable({ messages }: { messages: InboxMessage[] }) {
  const router = useRouter();

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="hidden pl-4 @2xl:table-cell">Reçu le</TableHead>
          <TableHead className="pl-4 @2xl:pl-3">Client</TableHead>
          <TableHead className="hidden @xl:table-cell">Objet</TableHead>
          <TableHead className="hidden @4xl:table-cell">Catégorie</TableHead>
          <TableHead className="pr-4">À faire</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {messages.map((message) => {
          const { client, category, verdict } = message;
          const href = `/clients/${encodeURIComponent(client.reference)}`;
          const outcome = VERDICT[verdict.action] ?? VERDICT.repondre;
          const renewal = renewalHref(message);
          const days = daysBetween(message.sentAt.slice(0, 10), TODAY);
          return (
            <TableRow key={message.id} className="cursor-pointer" onClick={() => router.push(href)}>
              <TableCell className="hidden pl-4 @2xl:table-cell">
                <time dateTime={message.sentAt} className="block tabular-nums">
                  {formatDate(message.sentAt)}
                </time>
                <span
                  className={cn("block text-xs text-muted-foreground", days > 30 && "text-danger")}
                >
                  {waitingText(days)}
                </span>
              </TableCell>
              {/* Below @xl the client column takes the free width and truncates. */}
              <TableCell className="w-full max-w-0 pl-4 @xl:w-auto @xl:max-w-none @2xl:pl-3">
                <div className="flex items-center gap-3">
                  <span className="hidden size-8 shrink-0 place-items-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground @4xl:grid">
                    {initials(client.name)}
                  </span>
                  <div className="min-w-0 @xl:max-w-44 @4xl:max-w-56">
                    <Link
                      href={href}
                      className="block truncate font-medium hover:text-primary"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {client.name}
                    </Link>
                    <span className="block truncate text-xs text-muted-foreground">
                      {BRANCH_LABEL[client.branch]} · {client.reference}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="hidden w-full max-w-0 @xl:table-cell">
                <span className="block truncate">{message.subject}</span>
                <span className="block truncate text-xs text-muted-foreground">{message.body}</span>
              </TableCell>
              <TableCell className="hidden @4xl:table-cell">
                <Badge variant={CATEGORY[category].tone}>{CATEGORY[category].label}</Badge>
              </TableCell>
              <TableCell className="pr-4">
                <Badge variant={outcome.tone} title={verdict.detail}>
                  {outcome.label}
                </Badge>
                {renewal && (
                  <Link
                    href={renewal}
                    className="mt-1 block text-xs font-medium text-primary hover:underline"
                    onClick={(event) => event.stopPropagation()}
                  >
                    Préparer la proposition
                  </Link>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
