"use client";

import { cn } from "cn";
import { X } from "lucide-react";
import { useId, useState } from "react";

const ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
export const isAddress = (text: string) => ADDRESS.test(text);

interface RecipientsFieldProps {
  label: string;
  value: string[];
  disabled: boolean;
  onChange: (addresses: string[]) => void;
}

/** Addresses as chips. Enter, a comma, a space or leaving the field adds what was typed. */
export function RecipientsField({ label, value, disabled, onChange }: RecipientsFieldProps) {
  const id = useId();
  const [typed, setTyped] = useState("");

  const add = (text: string) => {
    const added = text.split(/[\s,;]+/).filter(Boolean);
    if (added.length) onChange([...new Set([...value, ...added])]);
    setTyped("");
  };

  return (
    <div className="flex items-start gap-3 border-b border-border-subtle px-4 py-2">
      <label htmlFor={id} className="w-10 shrink-0 py-0.5 text-muted-foreground">
        {label}
      </label>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {value.map((address) => (
          <span
            key={address}
            title={isAddress(address) ? address : "Adresse invalide"}
            className={cn(
              "inline-flex max-w-full items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs font-medium",
              isAddress(address)
                ? "bg-accent text-accent-foreground"
                : "bg-danger-soft text-danger inset-ring inset-ring-danger/30",
            )}
          >
            <span className="truncate">{address}</span>
            <button
              type="button"
              disabled={disabled}
              aria-label={`Retirer ${address}`}
              onClick={() => onChange(value.filter((other) => other !== address))}
              className="grid size-4 shrink-0 place-items-center rounded-full hover:bg-foreground/10"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          inputMode="email"
          autoComplete="off"
          value={typed}
          disabled={disabled}
          placeholder={value.length ? "" : "adresse@exemple.fr"}
          onChange={({ target }) =>
            /[\s,;]/.test(target.value) ? add(target.value) : setTyped(target.value)
          }
          onBlur={() => add(typed)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add(typed);
            }
            if (event.key === "Backspace" && !typed) onChange(value.slice(0, -1));
          }}
          className="h-6 min-w-32 flex-1 bg-transparent outline-none placeholder:text-muted-foreground/70"
        />
      </div>
    </div>
  );
}
