"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/session/actions";
import { Field, FormError } from "./field";
import { PasswordField } from "./password-field";

interface Props {
  /** Demo account, pre-filled so a visitor gets in with one click. */
  demo: { email: string; password: string } | null;
}

export function SignInForm({ demo }: Props) {
  const [state, action, pending] = useActionState(signIn, null);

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
        <PasswordField
          id="password"
          label="Mot de passe"
          autoComplete="current-password"
          required
          defaultValue={demo?.password}
          hint={demo ? "Compte de démonstration pré-rempli." : undefined}
        />
        <FormError message={state?.error} />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
    </form>
  );
}
