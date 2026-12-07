import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { listActiveCategoryOptions } from "@/server/category-service";
import { getDocumentDetail } from "@/server/document-service";
import { toDateInput } from "@/lib/validation/common";
import { updateDocumentAction } from "@/features/documents/actions";
import { DocumentForm } from "@/features/documents/document-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Ubah Dokumen",
};

export default async function EditDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.DOCUMENT_EDIT);
  const { id } = await params;

  const doc = await getDocumentDetail(id);
  if (!doc) notFound();

  const activeCategories = await listActiveCategoryOptions();
  const categories = doc.category.isActive
    ? activeCategories
    : [{ id: doc.category.id, name: doc.category.name }, ...activeCategories];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={`/dokumen/${doc.id}`}
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke detail dokumen
      </Link>

      <Card>
        <CardHeader>
          <p className="micro-label">Metadata</p>
          <CardTitle>Ubah Metadata Dokumen</CardTitle>
          <CardDescription>
            Berkas tidak diubah di sini. Gunakan &quot;Ganti berkas&quot; untuk mengganti isi berkas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DocumentForm
            action={updateDocumentAction}
            categories={categories.map((category) => ({
              ...category,
              isActive: category.id === doc.category.id ? doc.category.isActive : true,
            }))}
            mode="edit"
            submitLabel="Simpan perubahan"
            values={{
              id: doc.id,
              title: doc.title,
              documentNumber: doc.documentNumber ?? "",
              categoryId: doc.categoryId,
              documentType: doc.documentType ?? "",
              documentDate: toDateInput(doc.documentDate),
              receivedDate: toDateInput(doc.receivedDate),
              unitName: doc.unitName ?? "",
              sender: doc.sender ?? "",
              recipient: doc.recipient ?? "",
              description: doc.description ?? "",
              tags: doc.tags ?? "",
              note: doc.note ?? "",
              accessLevel: doc.accessLevel,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
