import type { Metadata } from "next";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { listCategories } from "@/server/category-service";
import { createCategoryAction, setCategoryActiveAction } from "@/features/categories/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CategoryForm } from "./category-form";

export const metadata: Metadata = {
  title: "Kategori Dokumen",
};

export default async function CategoriesPage() {
  await requirePermission(PERMISSIONS.CATEGORY_MANAGE);
  const categories = await listCategories({ includeInactive: true });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Master Data"
        title="Kelola"
        accent="Kategori"
        description="Kategori tidak dihapus permanen — nonaktifkan kategori yang tidak dipakai agar dokumen lama tetap utuh."
      />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Kategori</CardTitle>
            <CardDescription>
              {categories.length} kategori terdaftar (termasuk yang nonaktif).
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            {categories.length === 0 ? (
              <div className="px-4">
                <EmptyState
                  title="Belum ada kategori"
                  description="Tambahkan kategori pertama melalui formulir di samping."
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead>Dokumen</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell className="max-w-72 whitespace-normal">
                        <p className="font-medium">{category.name}</p>
                        {category.description ? (
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {category.description}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="tabular-nums">{category.documentCount}</TableCell>
                      <TableCell>
                        <Badge variant={category.isActive ? "default" : "secondary"}>
                          {category.isActive ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/kategori/${category.id}`}
                            className={buttonVariants({ variant: "outline", size: "sm" })}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            Ubah
                          </Link>
                          <ConfirmActionButton
                            action={setCategoryActiveAction}
                            label={category.isActive ? "Nonaktifkan" : "Aktifkan"}
                            variant={category.isActive ? "destructive" : "secondary"}
                            size="sm"
                            confirmText={
                              category.isActive
                                ? `Nonaktifkan kategori "${category.name}"?`
                                : undefined
                            }
                            pendingLabel="Memproses…"
                          >
                            <input type="hidden" name="id" value={category.id} />
                            <input
                              type="hidden"
                              name="isActive"
                              value={category.isActive ? "false" : "true"}
                            />
                          </ConfirmActionButton>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="self-start">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="size-4" aria-hidden="true" />
              Tambah Kategori
            </CardTitle>
            <CardDescription>Nama kategori tidak boleh duplikat.</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryForm action={createCategoryAction} submitLabel="Tambah kategori" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
