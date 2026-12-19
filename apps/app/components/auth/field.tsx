import type * as React from "react";
import { Input } from "@/components/ui/input";

interface FieldProps extends React.ComponentProps<typeof Input> {
  id: string;
  label: string;
  hint?: string;
}

/** Labelled input of the auth forms; `name` defaults to `id`. */
export function Field({ id, label, hint, ...input }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium">
        {label}
      </label>
      <Input id={id} name={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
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
