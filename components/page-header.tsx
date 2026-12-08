import { cn } from "cn";

/**
 * Judul halaman: judul besar yang tegas, deskripsi singkat, dan slot aksi di
 * kanan. Prop `eyebrow` dipertahankan agar halaman lama tetap kompatibel,
 * tetapi tidak lagi ditampilkan (judul di bilah atas sudah memberi konteks).
 * Prop `accent` kini menyatu sebagai bagian judul biasa.
 */
export function PageHeader({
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
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 className="text-2xl font-bold tracking-tight text-balance text-foreground sm:text-[1.75rem]">
          {accent ? `${title} ${accent}` : title}
        </h2>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
