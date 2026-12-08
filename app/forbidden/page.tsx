import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Terlarang (403)",
};

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 bg-background p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-destructive/10 text-destructive">
        <ShieldAlert className="size-7" aria-hidden="true" />
      </span>
      <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-muted-foreground">403</p>
      <h1 className="text-3xl font-bold tracking-tight">
        Akses ditolak
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Anda tidak memiliki izin untuk membuka halaman ini. Jika Anda merasa ini keliru,
        hubungi Administrator sistem.
      </p>
      <div className="mt-4 flex gap-3">
        <Button variant="outline" render={<Link href="/dashboard" />}>
          Kembali ke Dashboard
        </Button>
      </div>
    </main>
  );
}
