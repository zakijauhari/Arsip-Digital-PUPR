import { cn } from "cn";

/**
 * Judul halaman bergaya editorial: label mikro mono (eyebrow), judul dengan
 * aksen warna opsional, deskripsi, dan slot aksi di kanan.
 */
export function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="micro-label flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block size-1.5 rotate-45 rounded-[1px] bg-primary"
            />
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-balance text-foreground">
          {title}
          {accent ? (
            <>
              {" "}
              <span className="text-[1.15em] text-primary">{accent}</span>
            </>
          ) : null}
        </h2>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
