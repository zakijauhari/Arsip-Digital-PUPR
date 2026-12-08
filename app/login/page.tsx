import type { Metadata } from "next";
import { BrandMark } from "@/components/brand-mark";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Halaman masuk ArsipDigital-PUPR.",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      {/* Panel kiri: kertas gambar teknik berlatar navy — identitas Dinas PUPR. */}
      <div className="blueprint hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div className="relative flex items-center gap-3">
          <BrandMark />
          <div>
            <p className="text-sm font-bold tracking-tight text-white">ArsipDigital-PUPR</p>
            <p className="text-xs text-sidebar-foreground/65">Dinas PUPR Provinsi Riau</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <h1 className="text-5xl leading-[1.08] font-bold tracking-tight text-balance text-white">
            Semua arsip dinas, tertata dan mudah dicari.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-sidebar-foreground/75">
            Simpan dokumen, telusuri berdasarkan kategori dan tahun, lalu unduh laporan
            kearsipan dalam satu tempat.
          </p>
        </div>

        <p className="relative text-sm text-sidebar-foreground/55">
          Sistem internal untuk pegawai yang berwenang.
        </p>
      </div>

      {/* Panel kanan: formulir masuk */}
      <div className="flex items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BrandMark />
            <div>
              <p className="text-sm font-bold tracking-tight">ArsipDigital-PUPR</p>
              <p className="text-xs text-muted-foreground">Dinas PUPR Provinsi Riau</p>
            </div>
          </div>

          <LoginForm />

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Tidak bisa masuk? Hubungi Administrator sistem.
          </p>
        </div>
      </div>
    </main>
  );
}
