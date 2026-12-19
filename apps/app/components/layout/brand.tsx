export function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden
        className="grid size-7 shrink-0 place-items-center rounded-md bg-foreground text-[13px] font-semibold text-background"
      >
        L
      </span>
      <span className="leading-tight">
        <span className="block text-[14.5px] font-semibold tracking-[-0.01em] text-foreground">
          Louha
        </span>
      </span>
    </span>
  );
}
