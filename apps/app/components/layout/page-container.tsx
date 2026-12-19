import { cn } from "cn";

export function PageContainer({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      className={cn(
        "mx-auto flex w-full min-w-0 max-w-[1600px] flex-col gap-6 px-4 pt-4 pb-10 md:px-8 md:pt-6 md:pb-12",
        className,
      )}
      {...props}
    />
  );
}
