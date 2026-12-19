"use client";

import { skipToken } from "@reduxjs/toolkit/query";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetEmployeeQuery, useListInterventionsQuery } from "@/lib/api/resources";
import { PLANNING_DAYS, TODAY } from "@/lib/domain/calendar";
import { DayPicker } from "./day-picker";
import { TechnicianIdentity } from "./technician-identity";
import { VisitCard } from "./visit-card";

function Visits({ technicianId, day }: { technicianId: string; day: string }) {
  const { data, isLoading, isError, refetch } = useListInterventionsQuery({
    technicianId,
    scheduledDate: day,
    include: "client,equipment",
    sort: "timeSlot",
    limit: 50,
  });

  if (isError) return <ErrorState onRetry={refetch} />;
  if (isLoading || !data) return <Skeleton className="h-48 w-full" />;
  if (!data.data.length) return <EmptyState title="Aucune visite prévue ce jour-là." />;

  return (
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      {data.data.map((visit) => (
        <VisitCard key={visit.id} visit={visit} />
      ))}
    </div>
  );
}

/** The day's visits of one technician. Opens on the first planned day that has visits. */
export function TechnicianDayView({ technicianRef }: { technicianRef: string }) {
  const { data: technician, isError, refetch } = useGetEmployeeQuery(technicianRef);
  const nextVisit = useListInterventionsQuery(
    technician
      ? {
          technicianId: technician.id,
          "scheduledDate[gte]": TODAY,
          sort: "scheduledDate",
          limit: 1,
        }
      : skipToken,
  );
  const [picked, setPicked] = useState<string | null>(null);

  if (isError) return <ErrorState onRetry={refetch} />;
  if (!technician || nextVisit.isLoading) return <Skeleton className="h-48 w-full" />;

  const firstDay = nextVisit.data?.data[0]?.scheduledDate;
  const day = picked ?? (firstDay && PLANNING_DAYS.includes(firstDay) ? firstDay : TODAY);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <TechnicianIdentity technician={technician} />
        <DayPicker value={day} onChange={setPicked} />
      </div>
      <Visits technicianId={technician.id} day={day} />
    </>
  );
}
