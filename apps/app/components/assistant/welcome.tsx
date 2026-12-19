import { Orb } from "./orb";

const SUGGESTIONS = [
  "Analyse le dernier email d'un client qui n'est plus sous contrat et prépare la réponse.",
  "Quels contrats arrivent à échéance ce mois-ci sans proposition envoyée ?",
  "Montre l'évolution des contrats perdus par trimestre.",
  "Quels clients perdus nous ont écrit depuis la fin de leur contrat ?",
  "Résume la situation du contrat CT-IDF-1454 avant de l'appeler.",
];

interface WelcomeProps {
  disabled: boolean;
  onAsk: (question: string) => void;
}

/** Empty conversation: what the assistant is for, questions to start with. */
export function Welcome({ disabled, onAsk }: WelcomeProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center md:py-16">
      <Orb state="breathing" size={64} />
      <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em]">Assistant</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        Posez une question sur un client, un contrat, une échéance ou le planning : l'assistant va
        chercher les chiffres dans Louha.
      </p>
      <div className="mt-4 flex max-w-xl flex-wrap justify-center gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => onAsk(suggestion)}
            className="rounded-full border bg-card px-3 py-1.5 text-xs font-medium shadow-xs transition-colors hover:border-primary/40 hover:text-primary disabled:pointer-events-none disabled:opacity-50"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
