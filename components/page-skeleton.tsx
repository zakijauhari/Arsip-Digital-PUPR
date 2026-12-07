import { Skeleton } from "@/components/ui/skeleton";

/**
 * Rangka (skeleton) untuk halaman daftar/dashboard. Dipakai oleh `loading.tsx`
 * agar perpindahan halaman terasa mulus dan tidak "gantung" (prd.md §3.1, §8.4).
 *
 * Semua nilai hanya tata letak — tidak ada data palsu yang ditampilkan.
 */
export function PageSkeleton({
  stats = 0,
  panels = 0,
  showFilter = true,
  rows = 8,
}: {
  /** Jumlah kartu statistik di bagian atas. */
  stats?: number;
  /** Jumlah panel besar (dua kolom), mis. grafik. */
  panels?: number;
  /** Tampilkan blok filter/aksi. */
  showFilter?: boolean;
  /** Jumlah baris tabel pada rangka. */
  rows?: number;
}) {
  return (
    <div className="space-y-6" aria-busy="true">
      <p className="sr-only" role="status">
        Memuat data…
      </p>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-full max-w-sm" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>

      {stats > 0 ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: stats }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : null}

      {showFilter ? <Skeleton className="h-44 rounded-xl" /> : null}

      {panels > 0 ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: panels }).map((_, index) => (
            <Skeleton key={index} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : null}

      <div className="space-y-3">
        <Skeleton className="h-4 w-56" />
        <div className="space-y-2 rounded-xl border bg-card p-4">
          {Array.from({ length: rows }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
