import { cn } from "cn";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DAY_NAMES } from "./job-info";

export const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

export interface DailyValue {
  dailyAt: string;
  days: number[];
}

/** The days and the Paris time of an automation. */
export function DailyFields({
  value: values,
  onChange: change,
}: {
  value: DailyValue;
  onChange: (part: Partial<DailyValue>) => void;
}) {
  const id = useId();
  return (
    <>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Jours</legend>
        <div className="flex gap-1.5">
          {EVERY_DAY.map((day) => {
            const on = values.days.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                aria-label={DAY_NAMES[day - 1]}
                onClick={() =>
                  change({
                    days: on ? values.days.filter((d) => d !== day) : [...values.days, day].sort(),
                  })
                }
                className={cn(
                  "grid size-9 cursor-pointer place-items-center rounded-full border text-sm font-medium transition-colors",
                  on
                    ? "border-primary bg-primary text-primary-foreground hover:bg-primary-hover"
                    : "bg-card text-muted-foreground hover:bg-muted",
                )}
              >
                {DAY_NAMES[day - 1].charAt(0).toUpperCase()}
              </button>
            );
          })}
        </div>
        {values.days.length === 0 && (
          <p className="text-xs text-danger">Choisissez au moins un jour.</p>
        )}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-time`} className="text-sm font-medium">
          Heure (Paris)
        </label>
        <Input
          id={`${id}-time`}
          type="time"
          value={values.dailyAt}
          onChange={(event) => change({ dailyAt: event.target.value })}
          required
          className="w-32"
        />
      </div>
    </>
  );
}

interface FormFooterProps {
  label: string;
  disabled: boolean;
  error?: string;
  onClose: () => void;
}

export function FormFooter({ label, disabled, error, onClose }: FormFooterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t bg-card p-4">
      <Button type="submit" disabled={disabled}>
        {label}
      </Button>
      <Button type="button" variant="ghost" onClick={onClose}>
        Annuler
      </Button>
      {error && (
        <p role="alert" className="w-full text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
