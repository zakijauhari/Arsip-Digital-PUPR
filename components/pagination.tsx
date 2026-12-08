import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";

/**
 * Navigasi halaman berbasis tautan (server-side). Filter saat ini
 * dipertahankan dengan menyalin seluruh query string.
 */
export function Pagination({
  basePath,
  params,
  page,
  pageCount,
  pageParam = "page",
  className,
}: {
  basePath: string;
  params: Record<string, string>;
  page: number;
  pageCount: number;
  pageParam?: string;
  className?: string;
}) {
  if (pageCount <= 1) return null;

  const hrefFor = (target: number) => {
    const search = new URLSearchParams(params);
    search.set(pageParam, String(target));
    return `${basePath}?${search.toString()}`;
  };

  const prevDisabled = page <= 1;
  const nextDisabled = page >= pageCount;

  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <p className="text-sm text-muted-foreground">
        Halaman <span className="font-semibold tabular-nums text-foreground">{page}</span> dari{" "}
        <span className="font-semibold tabular-nums text-foreground">{pageCount}</span>
      </p>
      <div className="flex items-center gap-2">
        {prevDisabled ? (
          <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-50")}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            Sebelumnya
          </span>
        ) : (
          <Link href={hrefFor(page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            Sebelumnya
          </Link>
        )}
        {nextDisabled ? (
          <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-50")}>
            Berikutnya
            <ChevronRight className="size-4" aria-hidden="true" />
          </span>
        ) : (
          <Link href={hrefFor(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Berikutnya
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
