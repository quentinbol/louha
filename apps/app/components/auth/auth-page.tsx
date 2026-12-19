import { Brand } from "@/components/layout/brand";

interface Props {
  title: string;
  children: React.ReactNode;
}

// Mesuré sur les données (reconduction expresse, échéances 2024 à 2026) : kaoly-hackathon-2026/PROBLEM-AND-SOLUTION.md.
const RENEWAL = [
  {
    label: "Proposition reçue",
    rate: "72 %",
    detail: "129 renouvelés sur 179",
    bar: "w-[72%] bg-primary",
  },
  {
    label: "Aucune proposition",
    rate: "17 %",
    detail: "35 renouvelés sur 208",
    bar: "w-[17%] bg-muted-foreground/40",
  },
];

export function AuthPage({ title, children }: Props) {
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <aside className="hidden flex-col justify-between gap-12 border-r bg-card p-10 lg:flex xl:p-14">
        <Brand />
        <div className="max-w-md space-y-8">
          <div className="space-y-3">
            <p className="text-[13px] font-medium text-primary">Renouvellement des contrats</p>
            <p className="text-3xl leading-tight font-semibold tracking-[-0.02em] text-balance">
              Aucun contrat de maintenance ne doit arriver à échéance sans proposition.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              La reconduction expresse exige une proposition au moins un mois avant l'échéance. Le
              Gardien des contrats montre à temps qui relancer, et avec quel argument.
            </p>
          </div>
          <figure className="space-y-4 rounded-xl border bg-subtle p-5">
            <figcaption className="text-[15px] leading-snug font-semibold tracking-[-0.01em]">
              Un client qui reçoit la proposition renouvelle 4 fois plus souvent.
            </figcaption>
            {RENEWAL.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex justify-between text-[13px]">
                  <span>{row.label}</span>
                  <span className="font-semibold tabular-nums">{row.rate}</span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div className={`h-2 rounded-full ${row.bar}`} />
                </div>
                <p className="text-xs text-muted-foreground">{row.detail}</p>
              </div>
            ))}
          </figure>
        </div>
        <p className="text-xs text-muted-foreground">Louha · Paris et Lyon</p>
      </aside>

      <div className="flex justify-center px-5 py-10 sm:px-8 lg:items-center">
        <div className="w-full max-w-[400px] space-y-8">
          <div className="lg:hidden">
            <Brand />
          </div>
          <h1 className="text-2xl leading-tight font-semibold tracking-[-0.02em]">{title}</h1>
          {children}
          <p className="border-t pt-6 text-sm text-muted-foreground">
            Pas encore de compte ? Un administrateur Louha le crée pour vous.
          </p>
        </div>
      </div>
    </main>
  );
}
