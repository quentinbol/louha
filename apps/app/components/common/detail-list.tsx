export interface Detail {
  label: string;
  value: React.ReactNode;
}

/** Label and value pairs, one per line. */
export function DetailList({ items }: { items: Detail[] }) {
  return (
    <dl className="divide-y text-sm">
      {items.map((item) => (
        <div key={item.label} className="flex justify-between gap-4 py-2 first:pt-0 last:pb-0">
          <dt className="shrink-0 text-muted-foreground">{item.label}</dt>
          <dd className="min-w-0 text-right break-words">{item.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
