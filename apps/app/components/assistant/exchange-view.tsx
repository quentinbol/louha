import { cn } from "cn";
import { CornerDownRight, RotateCcw } from "lucide-react";
import { ViewTransition } from "react";
import { Button } from "@/components/ui/button";
import { AnswerText } from "./answer/answer-text";
import { splitFollowUps, toPlainAnswer } from "./answer/blocks";
import { AnswerRefContext } from "./answer/email/email-context";
import { type Answer, type Exchange, sourceLabels } from "./conversation";
import { CopyButton } from "./copy-button";
import { sharedNames } from "./new-chat";
import { Orb } from "./orb";

const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

const askedOn = (date: Date) =>
  `${date.toDateString() === new Date().toDateString() ? "Aujourd'hui" : day.format(date)} · ${time.format(date)}`;

/** The Louha data Claude read before answering. */
function Sources({ labels }: { labels: string[] }) {
  if (!labels.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Données consultées :</span>
      {labels.map((label) => (
        <span key={label} className="rounded-full border bg-card px-2 py-0.5 font-medium">
          {label}
        </span>
      ))}
    </div>
  );
}

/** From under the question, down past the assistant's name, into the first line of the answer. */
const Arrow = ({ drawn }: { drawn: boolean }) => (
  <svg
    aria-hidden
    width="20"
    height="63"
    viewBox="0 0 20 63"
    className="absolute -top-[46px] -left-[25px] fill-none stroke-muted-foreground/70 [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.5]"
  >
    <path pathLength={1} className={cn(drawn && "arrow-draw")} d="M3 1 V50 Q3 58 11 58 H18" />
    <path className={cn(drawn && "arrow-head")} d="M14 54 L18 58 L14 62" />
  </svg>
);

/** Questions Claude suggests asking next. */
function FollowUps({ questions, onAsk }: { questions: string[]; onAsk: (q: string) => void }) {
  return (
    <ul aria-label="Questions suivantes" className="flex flex-col items-start gap-1.5">
      {questions.map((question) => (
        <li key={question}>
          <button
            type="button"
            onClick={() => onAsk(question)}
            className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-left text-[13px] shadow-xs transition-colors hover:border-primary/40 hover:text-primary"
          >
            <CornerDownRight className="size-3.5 shrink-0 text-muted-foreground" />
            {question}
          </button>
        </li>
      ))}
    </ul>
  );
}

interface AnswerBodyProps {
  answer: Answer;
  onRetry?: () => void;
  onAsk?: (question: string) => void;
}

function AnswerBody({ answer, onRetry, onAsk }: AnswerBodyProps) {
  if (answer.status === "pending") {
    return <p className="animate-pulse text-sm text-muted-foreground">Rédaction de la réponse…</p>;
  }
  if (answer.status === "error") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <p role="alert" className="text-danger">
          {answer.message}
        </p>
        {onRetry && (
          <Button variant="ghost" size="sm" onClick={onRetry}>
            <RotateCcw />
            Réessayer
          </Button>
        )}
      </div>
    );
  }
  const { text, followUps } = splitFollowUps(answer.text);
  return (
    <div className="flex flex-col gap-3 motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in">
      <Sources labels={sourceLabels(answer.toolCalls)} />
      <AnswerRefContext value={answer.saved}>
        <AnswerText text={text} />
      </AnswerRefContext>
      {answer.truncated && (
        <p className="text-xs text-warning">
          Réponse coupée : elle dépassait la longueur maximale.
        </p>
      )}
      <div className="-ml-1">
        <CopyButton text={toPlainAnswer(answer.text)} />
      </div>
      {onAsk && followUps.length > 0 && <FollowUps questions={followUps} onAsk={onAsk} />}
    </div>
  );
}

interface ExchangeViewProps {
  exchange: Exchange;
  onRetry?: () => void;
  /** Given on the last exchange only: follow-up questions continue from there. */
  onAsk?: (question: string) => void;
  /** First opening of an answer prepared by an automation: the arrow draws, then it unfolds. */
  arriving?: boolean;
  /** The conversation, on its first exchange: a notification's orb and title land here. */
  sharedId?: string;
}

/** One question, an arrow, and the assistant's answer below it. */
export function ExchangeView({
  exchange,
  onRetry,
  onAsk,
  arriving = false,
  sharedId,
}: ExchangeViewProps) {
  const names = sharedId ? sharedNames(sharedId) : undefined;
  return (
    <article className="flex scroll-mt-4 flex-col">
      <div className="mb-3.5 flex items-center gap-2.5 text-[11px] text-muted-foreground">
        <i aria-hidden className="h-px flex-1 bg-border" />
        <span>{askedOn(exchange.askedAt)}</span>
        <i aria-hidden className="h-px flex-1 bg-border" />
      </div>
      <ViewTransition name={names?.question} share="chat-question" default="none">
        <p className="mb-4 w-fit text-[17px] leading-snug font-semibold tracking-[-0.01em] whitespace-pre-wrap">
          {exchange.question}
        </p>
      </ViewTransition>
      <div className="pl-7">
        <div className="mb-2.5 flex items-center gap-2.5">
          <ViewTransition name={names?.orb} share="chat-orb" default="none">
            <span className="size-7">
              <Orb state="composing" size={28} paused={exchange.answer.status !== "pending"} />
            </span>
          </ViewTransition>
          <b className="text-[13px] font-semibold">Assistant</b>
        </div>
        <div className="relative min-w-0">
          <Arrow drawn={arriving} />
          <div className={cn(arriving && "answer-unfold")}>
            <AnswerBody answer={exchange.answer} onRetry={onRetry} onAsk={onAsk} />
          </div>
        </div>
      </div>
    </article>
  );
}
