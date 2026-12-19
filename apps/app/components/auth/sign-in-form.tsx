"use client";

import { useActionState } from "react";
import { signIn } from "@/lib/session/actions";
import { Field, FormError } from "./field";
import { RoleChoice } from "./role-option";

interface Props {
  /** Demo account, pre-filled so a visitor gets in with one click. */
  demo: { email: string; password: string } | null;
}

export function SignInForm({ demo }: Props) {
  const [state, action] = useActionState(signIn, null);

  return (
    <form action={action} className="space-y-6">
      <div className="space-y-3">
        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state?.values?.email ?? demo?.email}
        />
        <Field
          id="password"
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          required
          defaultValue={demo?.password}
          hint={demo ? "Compte de démonstration pré-rempli." : undefined}
        />
        <FormError message={state?.error} />
      </div>
      <RoleChoice />
    </form>
  );
}
