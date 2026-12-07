import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 bg-background p-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground ring-1 ring-border">
        <FileQuestion className="size-7" aria-hidden="true" />
      </span>
      <p className="micro-label mt-2">Error 404</p>
      <h1 className="text-2xl font-semibold tracking-tight">
        Halaman tidak <span className="text-primary">ditemukan</span>
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Halaman yang Anda cari tidak tersedia atau sudah dipindahkan.
      </p>
      <div className="mt-4 flex gap-3">
        <Button render={<Link href="/dashboard" />}>Kembali ke Dashboard</Button>
      </div>
    </main>
  );
}
