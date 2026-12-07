import { Inbox } from "lucide-react";

/** Keadaan kosong yang konsisten untuk tabel/daftar. */
export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-lg bg-background text-muted-foreground ring-1 ring-border">
        <Inbox className="size-5" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium">{title}</p>
      {description ? (
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      ) : null}
      {children}
    </div>
  );
}
