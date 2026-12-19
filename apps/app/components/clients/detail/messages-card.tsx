"use client";

import { cn } from "cn";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useListEmailsQuery } from "@/lib/api/resources";
import type { Email } from "@/lib/api/types";
import { formatDate } from "@/lib/format";

function MessageItem({ message }: { message: Email }) {
  const incoming = message.direction === "inbound";
  const Icon = incoming ? ArrowDownLeft : ArrowUpRight;

  return (
    <li className="flex gap-3 py-3">
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-full",
          incoming ? "bg-info-soft text-info" : "bg-muted text-muted-foreground",
        )}
        title={incoming ? "Reçu du client" : "Envoyé par Brévane"}
      >
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-sm font-medium">
            {message.subject ?? "Sans objet"}
          </p>
          {message.answered === false && <Badge variant="danger">Sans réponse</Badge>}
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {formatDate(message.sentAt)}
          </span>
        </div>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{message.body}</p>
      </div>
    </li>
  );
}

export function MessagesCard({ clientId }: { clientId: string }) {
  const { data, isLoading, isError, refetch } = useListEmailsQuery({
    clientId,
    sort: "-sentAt",
    limit: 6,
  });
  const messages = data?.data ?? [];

  return (
    <Card data-compact={(data && messages.length < 3) || undefined}>
      <CardHeader>
        <CardTitle>Derniers messages</CardTitle>
        <CardDescription>
          {data ? `${data.meta.total} échangés avec Brévane` : "Chargement"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isError && <ErrorState onRetry={refetch} />}
        {isLoading && <Skeleton className="h-32 w-full" />}
        {data && !messages.length && <EmptyState title="Aucun message rattaché à ce client." />}
        <ul className="divide-y">
          {messages.map((message) => (
            <MessageItem key={message.id} message={message} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
