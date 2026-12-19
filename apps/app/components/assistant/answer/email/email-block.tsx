"use client";

import { useContext } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetConversationEmailsQuery } from "@/lib/api/conversation-emails";
import type { EmailDraft } from "../blocks";
import { type AnswerRef, AnswerRefContext } from "./email-context";
import { EmailEditor } from "./email-editor";
import { EmailReceipt } from "./email-receipt";

const REFRESH_MS = 15_000;

interface EmailBlockProps {
  draft: EmailDraft;
  position: number;
}

function SavedEmail({ draft, position, answer }: EmailBlockProps & { answer: AnswerRef }) {
  const { conversationId, messageId } = answer;
  const emails = useGetConversationEmailsQuery(conversationId, { refetchOnMountOrArgChange: true });
  const saved = emails.data?.data.find(
    (email) => email.messageId === messageId && email.position === position,
  );
  // A scheduled email leaves on its own: follow it.
  const moving = saved?.status === "programme" || saved?.status === "envoi";
  useGetConversationEmailsQuery(conversationId, {
    skip: !moving,
    pollingInterval: REFRESH_MS,
    skipPollingIfUnfocused: true,
  });

  // Without its state, an email already sent would look like a draft.
  if (!emails.data) {
    if (!emails.isError) return <Skeleton className="h-72 rounded-xl" />;
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed bg-card px-4 py-3">
        <p role="alert" className="text-danger">
          L'email n'a pas pu être chargé.
        </p>
        <Button variant="outline" size="sm" onClick={emails.refetch}>
          Réessayer
        </Button>
      </div>
    );
  }

  const { testMailbox } = emails.data;
  if (saved && saved.status !== "brouillon" && saved.status !== "echec")
    return <EmailReceipt conversationId={conversationId} email={saved} testMailbox={testMailbox} />;
  return (
    <EmailEditor
      answer={answer}
      position={position}
      draft={draft}
      saved={saved}
      testMailbox={testMailbox}
    />
  );
}

/** An email Claude wrote, ready to correct and send from the conversation. */
export function EmailBlock(props: EmailBlockProps) {
  const answer = useContext(AnswerRefContext);
  return answer && <SavedEmail {...props} answer={answer} />;
}
