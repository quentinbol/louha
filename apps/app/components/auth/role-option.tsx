"use client";

import { ChevronRight, ClipboardList, Truck } from "lucide-react";
import { useFormStatus } from "react-dom";
import { ROLES, type Role } from "@/lib/session/roles";

const ICON = { gestionnaire: ClipboardList, technicien: Truck } satisfies Record<Role, unknown>;

/** Submit button of the sign-in form: signs in and opens this space. */
export function RoleOption({ value: role }: { value: Role }) {
  const { pending } = useFormStatus();
  const { label, description } = ROLES[role];
  const Icon = ICON[role];

  return (
    <button
      type="submit"
      name="role"
      value={role}
      disabled={pending}
      className="group flex w-full cursor-pointer items-center gap-3.5 rounded-xl border bg-card p-3.5 text-left shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground inset-ring inset-ring-primary/10">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
      </span>
      <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </button>
  );
}

/** The space buttons that end both auth forms: the clicked one submits the form. */
export function RoleChoice() {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-[13px] font-medium">Choisissez votre espace</legend>
      <RoleOption value="gestionnaire" />
      <RoleOption value="technicien" />
    </fieldset>
  );
}
