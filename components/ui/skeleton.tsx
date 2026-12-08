import { cn } from "cn";

/** Placeholder berdenyut untuk status memuat halaman/data (prd.md §8.4). */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-muted", className)}
      {...props}
    />
  );
}
