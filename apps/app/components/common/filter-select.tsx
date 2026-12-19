import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL = "__all__";

interface FilterSelectProps<T extends string> {
  label: string;
  value: T | null;
  options: Record<T, string>;
  /** Label of the "no filter" item; without it, a value is always selected (e.g. a sort). */
  allLabel?: string;
  onChange: (value: T | null) => void;
}

/** Full width, or 11rem from the `@xl` size of the nearest `@container`. */
export function FilterSelect<T extends string>(props: FilterSelectProps<T>) {
  const { label, value, options, allLabel, onChange } = props;
  return (
    <Select value={value ?? ALL} onValueChange={(v) => onChange(v === ALL ? null : (v as T))}>
      <SelectTrigger aria-label={label} className="w-full bg-card @xl:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allLabel && <SelectItem value={ALL}>{allLabel}</SelectItem>}
        {(Object.entries(options) as [T, string][]).map(([key, text]) => (
          <SelectItem key={key} value={key}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
