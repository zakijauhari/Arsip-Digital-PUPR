import { Construction } from "lucide-react";

/**
 * Komponen penanda halaman/fitur yang belum tersedia.
 * PRD mensyaratkan setiap fitur yang belum jadi ditandai secara eksplisit
 * alih-alih menampilkan UI palsu.
 */
export function FeatureNotReady({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed bg-card/60 p-8">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
          <Construction className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}