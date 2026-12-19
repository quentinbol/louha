"use client";

import { cn } from "cn";
import { ArrowLeft, Check, Pencil, SquarePen, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type ConversationSummary,
  useDeleteConversationMutation,
  useListConversationsQuery,
  useRenameConversationMutation,
} from "@/lib/api/assistant";
import { groupByAge } from "./history-groups";
import { CONVERSATION_PARAM, conversationHref, useNewChat } from "./new-chat";

interface ItemProps {
  conversation: ConversationSummary;
  active: boolean;
  onOpen: () => void;
  onDeleted: () => void;
}

const ICON_BUTTON = "size-7 shrink-0 text-muted-foreground";

function RenameForm({
  conversation,
  onClose,
}: {
  conversation: ConversationSummary;
  onClose: () => void;
}) {
  const [rename, { isLoading, isError }] = useRenameConversationMutation();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = String(new FormData(event.currentTarget).get("title")).trim();
    if (!title) return;
    if (title !== conversation.title) {
      const { error } = await rename({ id: conversation.id, title });
      if (error) return;
    }
    onClose();
  };

  return (
    <form onSubmit={submit} className="py-0.5">
      <div className="flex items-center gap-0.5">
        <Input
          name="title"
          aria-label="Nom de la conversation"
          aria-invalid={isError}
          defaultValue={conversation.title}
          maxLength={120}
          required
          autoFocus
          onKeyDown={(event) => event.key === "Escape" && onClose()}
          className="h-8 min-w-0 flex-1 px-2 text-[13px] md:text-[13px]"
        />
        <Button
          type="submit"
          variant="ghost"
          size="icon-sm"
          className={ICON_BUTTON}
          aria-label="Enregistrer le nom"
          disabled={isLoading}
        >
          <Check />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className={ICON_BUTTON}
          aria-label="Annuler"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      {isError && (
        <p role="alert" className="px-2 pt-1 text-xs text-danger">
          Le nom n'a pas été enregistré. Réessayez.
        </p>
      )}
    </form>
  );
}

function DeleteConfirm({
  conversation,
  onClose,
  onDeleted,
}: {
  conversation: ConversationSummary;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [remove, { isLoading, isError, error: failure }] = useDeleteConversationMutation();
  const scheduled = failure && "status" in failure && failure.status === 409;

  const confirm = async () => {
    const { error } = await remove(conversation.id);
    if (!error) onDeleted();
  };

  return (
    <div className="rounded-md bg-danger-soft p-2 text-[13px]">
      <p className="truncate font-medium">{conversation.title}</p>
      <p role={isError ? "alert" : undefined} className="mt-0.5 text-xs text-danger">
        {scheduled
          ? "Un email est programmé dans cette conversation : annulez-le d'abord."
          : isError
            ? "La suppression a échoué. Réessayez."
            : "Supprimer définitivement ?"}
      </p>
      <div className="mt-2 flex gap-1.5">
        <Button variant="destructive" size="sm" disabled={isLoading} onClick={confirm}>
          Supprimer
        </Button>
        <Button variant="ghost" size="sm" autoFocus onClick={onClose}>
          Annuler
        </Button>
      </div>
    </div>
  );
}

function HistoryItem({ conversation, active, onOpen, onDeleted }: ItemProps) {
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const close = () => setMode("view");

  if (mode === "rename") return <RenameForm conversation={conversation} onClose={close} />;
  if (mode === "delete") {
    return <DeleteConfirm conversation={conversation} onClose={close} onDeleted={onDeleted} />;
  }
  return (
    <div
      className={cn(
        "group/item flex items-center rounded-md transition-colors hover:bg-muted",
        active && "bg-accent text-accent-foreground hover:bg-accent",
      )}
    >
      <Link
        href={conversationHref(conversation.id)}
        title={conversation.title}
        aria-current={active ? "page" : undefined}
        onClick={onOpen}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px]",
          conversation.unread && "font-semibold text-foreground",
        )}
      >
        <span className="min-w-0 truncate">{conversation.title}</span>
        {conversation.unread && (
          <span className="ml-auto size-2 shrink-0 rounded-full bg-primary">
            <span className="sr-only">Non lue</span>
          </span>
        )}
      </Link>
      {/* Always visible on touch screens, which have no hover. */}
      <span className="flex shrink-0 overflow-hidden group-focus-within/item:w-auto group-hover/item:w-auto pointer-fine:w-0">
        <Button
          variant="ghost"
          size="icon-sm"
          className={ICON_BUTTON}
          aria-label={`Renommer « ${conversation.title} »`}
          onClick={() => setMode("rename")}
        >
          <Pencil className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className={cn(ICON_BUTTON, "hover:text-danger")}
          aria-label={`Supprimer « ${conversation.title} »`}
          onClick={() => setMode("delete")}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </span>
    </div>
  );
}

interface HistoryProps {
  /** Puts the normal menu back in the sidebar. */
  onBack: () => void;
  /** A conversation was chosen: the sidebar closes on a phone. */
  onNavigate: () => void;
}

/** Takes over the sidebar on the assistant: the visitor's own conversations, latest first. */
export function History({ onBack, onNavigate }: HistoryProps) {
  const { data, isLoading, isError, refetch } = useListConversationsQuery();
  const activeId = useSearchParams().get(CONVERSATION_PARAM);
  const { startNew } = useNewChat();

  return (
    <nav aria-label="Historique des conversations" className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 px-3 pt-4 pb-3">
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="icon-sm" aria-label="Retour au menu" onClick={onBack}>
            <ArrowLeft />
          </Button>
          <h2 className="text-sm font-semibold">Conversations</h2>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start"
          onClick={() => {
            startNew();
            onNavigate();
          }}
        >
          <SquarePen />
          Nouvelle conversation
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {isLoading && <Skeleton className="h-24 w-full" />}
        {isError && (
          <div className="px-2.5 text-[13px] text-muted-foreground">
            <p>L'historique ne s'est pas chargé.</p>
            <Button variant="link" size="sm" className="h-auto p-0" onClick={refetch}>
              Réessayer
            </Button>
          </div>
        )}
        {data?.length === 0 && (
          <p className="px-2.5 text-[13px] text-muted-foreground">
            Vos conversations apparaîtront ici.
          </p>
        )}
        {groupByAge(data ?? [], new Date()).map((group) => (
          <section key={group.label}>
            <h3 className="mb-1 px-2.5 text-xs font-medium text-muted-foreground">{group.label}</h3>
            <ul className="space-y-0.5">
              {group.conversations.map((conversation) => (
                <li key={conversation.id}>
                  <HistoryItem
                    conversation={conversation}
                    active={conversation.id === activeId}
                    onOpen={onNavigate}
                    onDeleted={() => conversation.id === activeId && startNew()}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}
