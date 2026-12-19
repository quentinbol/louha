import type * as React from "react";
import { Input } from "@/components/ui/input";

interface FieldProps extends Omit<React.ComponentProps<typeof Input>, "action"> {
  id: string;
  label: string;
  hint?: string;
  /** Button placed inside the input, on the right. */
  action?: React.ReactNode;
}

/** Labelled input of the auth forms; `name` defaults to `id`. */
export function Field({ id, label, hint, action, ...input }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium">
        {label}
      </label>
      <div className="relative">
        <Input id={id} name={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
        {action}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger inset-ring inset-ring-danger/20"
    >
      {message}
    </p>
  );
}
