import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 bg-background p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-primary/8 text-primary">
        <FileQuestion className="size-7" aria-hidden="true" />
      </span>
      <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-muted-foreground">404</p>
      <h1 className="text-3xl font-bold tracking-tight">
        Halaman tidak ditemukan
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
