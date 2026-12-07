import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { getCategoryById } from "@/server/category-service";
import { updateCategoryAction } from "@/features/categories/actions";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CategoryForm } from "../category-form";

export const metadata: Metadata = {
  title: "Ubah Kategori",
};

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.CATEGORY_MANAGE);
  const { id } = await params;
  const category = await getCategoryById(id);
  if (!category) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link
        href="/kategori"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke daftar kategori
      </Link>

      <Card>
        <CardHeader>
          <p className="micro-label">Master Data</p>
          <CardTitle>Ubah Kategori</CardTitle>
          <CardDescription>
            Kategori ini dipakai oleh {category._count.documents} dokumen.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryForm
            action={updateCategoryAction}
            submitLabel="Simpan perubahan"
            defaultValues={{
              name: category.name,
              description: category.description ?? "",
            }}
            hiddenFields={<input type="hidden" name="id" value={category.id} />}
          />
        </CardContent>
      </Card>
    </div>
  );
}
