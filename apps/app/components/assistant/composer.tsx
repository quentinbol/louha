"use client";

import { ArrowUp } from "lucide-react";
import { type FormEvent, useState } from "react";

interface ComposerProps {
  /** The assistant cannot answer at all: typing is off. */
  disabled: boolean;
  /** An answer is on its way: the next question waits. */
  busy: boolean;
  onSend: (question: string) => void;
}

export function Composer({ disabled, busy, onSend }: ComposerProps) {
  const [value, setValue] = useState("");
  const question = value.trim();
  const canSend = !disabled && !busy && question.length > 0;

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSend) return;
    onSend(question);
    setValue("");
  };

  return (
    <form
      onSubmit={submit}
      className="flex items-end gap-2 rounded-3xl border bg-muted/70 py-1.5 pr-1.5 pl-4 transition-[border-color,box-shadow] focus-within:border-primary/40 focus-within:ring-[3px] focus-within:ring-primary/10"
    >
      <label htmlFor="assistant-question" className="sr-only">
        Votre question
      </label>
      <textarea
        id="assistant-question"
        rows={1}
        maxLength={20_000}
        value={value}
        disabled={disabled}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
          }
        }}
        placeholder="Posez votre question…"
        className="field-sizing-content max-h-40 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
      />
      <button
        type="submit"
        disabled={!canSend}
        aria-label="Envoyer la question"
        className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary-hover disabled:bg-muted-foreground/15 disabled:text-muted-foreground"
      >
        <ArrowUp className="size-4" />
      </button>
    </form>
  );
}
