import { connection } from "next/server";
import { AuthPage } from "@/components/auth/auth-page";
import { SignInForm } from "@/components/auth/sign-in-form";

export default async function SignInPage() {
  await connection(); // read the demo account at request time, not at build time
  const { DEMO_EMAIL, DEMO_PASSWORD } = process.env;
  const demo = DEMO_EMAIL && DEMO_PASSWORD ? { email: DEMO_EMAIL, password: DEMO_PASSWORD } : null;

  return (
    <AuthPage title="Connexion">
      <SignInForm demo={demo} />
    </AuthPage>
  );
}
