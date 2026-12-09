import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { getCategoryById } from "@/server/category-service";
import { updateCategoryAction } from "@/features/categories/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { CategoryForm } from "../category-form";
import type { FormState } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Ubah Kategori" };

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission(PERMISSIONS.CATEGORY_MANAGE);
  const { id } = await params;
  const category = await getCategoryById(id);
  if (!category) notFound();
  async function action(_prevState: FormState, formData: FormData): Promise<FormState> {
    "use server";
    formData.set("id", category!.id);
    return updateCategoryAction(_prevState, formData);
  }
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Master Data" title="Ubah" accent="Kategori" description="Perubahan nama kategori langsung berlaku pada dokumen terkait." />
      <Card className="max-w-lg">
        <CardHeader><CardTitle>Detail Kategori</CardTitle><CardDescription>Dipakai oleh {category._count.documents} dokumen.</CardDescription></CardHeader>
        <CardContent><CategoryForm action={action} submitLabel="Simpan perubahan" defaultValues={{ name: category.name, description: category.description ?? "" }} /></CardContent>
      </Card>
    </div>
  );
}
