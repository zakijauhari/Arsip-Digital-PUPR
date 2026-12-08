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
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
        <Inbox className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-1 text-sm font-semibold">{title}</p>
      {description ? (
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      ) : null}
      {children}
    </div>
  );
}
