import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PLANNING_DAYS } from "@/lib/domain/calendar";
import { formatWeekday } from "@/lib/format";

interface DayPickerProps {
  value: string;
  onChange: (day: string) => void;
}

/** Days covered by the planning export: five equal columns on a phone, a compact row above. */
export function DayPicker({ value, onChange }: DayPickerProps) {
  return (
    <Tabs value={value} onValueChange={onChange} className="w-full sm:w-auto">
      <TabsList className="grid w-full grid-cols-5 sm:inline-flex sm:w-fit">
        {PLANNING_DAYS.map((day) => (
          <TabsTrigger key={day} value={day} className="min-w-0 px-1 tabular-nums sm:px-2.5">
            {formatWeekday(day)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
