"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 bg-background p-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/15">
        <TriangleAlert className="size-7" aria-hidden="true" />
      </span>
      <p className="micro-label mt-2">Error 500</p>
      <h1 className="text-2xl font-semibold tracking-tight">
        Terjadi <span className="text-primary">kesalahan</span>
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Aplikasi mengalami kendala tak terduga. Silakan coba lagi atau hubungi Administrator
        jika masalah berlanjut.
      </p>
      <div className="mt-4 flex gap-3">
        <Button onClick={reset}>Coba lagi</Button>
      </div>
    </main>
  );
}
