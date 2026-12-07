import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { listActiveCategoryOptions } from "@/server/category-service";
import { createDocumentAction } from "@/features/documents/actions";
import { DocumentForm } from "@/features/documents/document-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Tambah Dokumen",
};

export default async function NewDocumentPage() {
  await requirePermission(PERMISSIONS.DOCUMENT_CREATE);
  const categories = await listActiveCategoryOptions();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/dokumen"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke daftar dokumen
      </Link>

      <Card>
        <CardHeader>
          <p className="micro-label">Unggah &amp; Metadata</p>
          <CardTitle>Tambah Dokumen</CardTitle>
          <CardDescription>
            Lengkapi metadata dan unggah berkas. Berkas disimpan privat di server dan hanya
            dapat diunduh oleh pengguna yang berizin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <p className="text-sm text-destructive">
              Belum ada kategori aktif. Administrator harus membuat kategori terlebih dahulu.
            </p>
          ) : (
            <DocumentForm
              action={createDocumentAction}
              categories={categories.map((category) => ({ ...category, isActive: true }))}
              mode="create"
              submitLabel="Simpan dokumen"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
