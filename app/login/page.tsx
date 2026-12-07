import type { Metadata } from "next";
import { BrandMark } from "@/components/brand-mark";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Halaman masuk ArsipDigital-PUPR.",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      {/* Panel kiri: identitas sistem (desktop) — navy agar logo menyatu. */}
      <div className="relative hidden flex-col justify-between border-r border-sidebar-border bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2.5">
          <BrandMark />
          <span className="text-sm font-semibold tracking-tight">ArsipDigital-PUPR</span>
        </div>

        <div className="max-w-md">
          <p className="micro-label text-sidebar-foreground/60">Dinas PUPR Provinsi Riau</p>
          <h1 className="mt-4 text-4xl leading-tight font-semibold tracking-tight text-balance">
            Arsip yang rapi,{" "}
            <span className="text-sidebar-primary">terlacak</span>, dan aman.
          </h1>
          <p className="mt-4 text-sm text-sidebar-foreground/70">
            Sistem Informasi Pengarsipan Dokumen — kelola, telusuri, dan laporkan arsip
            digital dalam satu tempat.
          </p>
        </div>

        <p className="micro-label text-sidebar-foreground/50">
          Sistem internal · Akses terbatas untuk pegawai berwenang
        </p>
      </div>

      {/* Panel kanan: formulir masuk */}
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-4">
          <div className="space-y-2 lg:hidden">
            <div className="flex items-center gap-2.5">
              <BrandMark />
              <span className="text-sm font-semibold tracking-tight">ArsipDigital-PUPR</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Sistem Informasi Pengarsipan Dokumen · Dinas PUPR Provinsi Riau.
            </p>
          </div>

          <LoginForm />

          <p className="text-center text-xs text-muted-foreground">
            Hubungi Administrator sistem jika Anda tidak dapat mengakses akun.
          </p>
        </div>
      </div>
    </main>
  );
}
