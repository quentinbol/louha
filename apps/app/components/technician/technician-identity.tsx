import type { Employee } from "@/lib/api/types";
import { BRANCH_LABEL } from "@/lib/domain/contract";

/** Whose round this is: initials, name, job and branch. */
export function TechnicianIdentity({ technician }: { technician: Employee }) {
  const initials = technician.initials ?? `${technician.firstName[0]}${technician.lastName[0]}`;
  const details = [
    technician.jobTitle,
    technician.branch && `agence ${BRANCH_LABEL[technician.branch]}`,
  ];

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
        {initials}
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold">
          Tournée de {technician.firstName} {technician.lastName}
        </p>
        <p className="truncate text-sm text-muted-foreground">
          {details.filter(Boolean).join(" · ")}
        </p>
      </div>
    </div>
  );
}
