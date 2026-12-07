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
      <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/15">
        <ShieldAlert className="size-7" aria-hidden="true" />
      </span>
      <p className="micro-label mt-2">Error 403</p>
      <h1 className="text-2xl font-semibold tracking-tight">
        Akses <span className="text-primary">ditolak</span>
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
