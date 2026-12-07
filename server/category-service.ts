import "server-only";
import { prisma } from "@/lib/prisma";
import { serviceError, serviceOk, type ServiceResult } from "@/lib/service-result";
import { slugify } from "@/lib/slug";
import type { CategoryInput } from "@/lib/validation/category";

export type CategoryListItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  documentCount: number;
  createdAt: Date;
  updatedAt: Date;
};

/** Daftar kategori beserta jumlah dokumen (prd.md §5.6). */
export async function listCategories(options?: {
  includeInactive?: boolean;
}): Promise<CategoryListItem[]> {
  const categories = await prisma.category.findMany({
    where: options?.includeInactive ? undefined : { isActive: true },
    orderBy: { name: "asc" },
    include: { _count: { select: { documents: true } } },
  });

  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    isActive: category.isActive,
    documentCount: category._count.documents,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  }));
}

/** Hanya kategori aktif, untuk dropdown pemilihan dokumen. */
export async function listActiveCategoryOptions(): Promise<
  { id: string; name: string }[]
> {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function getCategoryById(id: string) {
  return prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { documents: true } } },
  });
}

export async function createCategory(
  input: CategoryInput,
  actorId: string,
): Promise<ServiceResult<{ id: string }>> {
  const slug = slugify(input.name);
  if (!slug) {
    return serviceError("Nama kategori tidak valid.", {
      fieldErrors: { name: "Nama kategori tidak valid." },
    });
  }

  const existing = await prisma.category.findFirst({
    where: { OR: [{ slug }, { name: { equals: input.name } }] },
    select: { id: true, name: true },
  });
  if (existing) {
    return serviceError("Nama kategori sudah digunakan.", {
      fieldErrors: { name: "Nama kategori sudah digunakan." },
      code: "CONFLICT",
    });
  }

  const category = await prisma.category.create({
    data: {
      name: input.name,
      slug,
      description: input.description || null,
      createdById: actorId,
    },
    select: { id: true },
  });

  return serviceOk({ id: category.id });
}

export async function updateCategory(
  id: string,
  input: CategoryInput,
): Promise<ServiceResult<{ id: string }>> {
  const current = await prisma.category.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!current) {
    return serviceError("Kategori tidak ditemukan.", { code: "NOT_FOUND" });
  }

  const slug = slugify(input.name);
  if (!slug) {
    return serviceError("Nama kategori tidak valid.", {
      fieldErrors: { name: "Nama kategori tidak valid." },
    });
  }

  const duplicate = await prisma.category.findFirst({
    where: {
      OR: [{ slug }, { name: { equals: input.name } }],
      NOT: { id },
    },
    select: { id: true },
  });
  if (duplicate) {
    return serviceError("Nama kategori sudah digunakan.", {
      fieldErrors: { name: "Nama kategori sudah digunakan." },
      code: "CONFLICT",
    });
  }

  await prisma.category.update({
    where: { id },
    data: {
      name: input.name,
      slug,
      description: input.description || null,
    },
  });

  return serviceOk({ id });
}

/** Mengaktifkan/menonaktifkan kategori. Kategori tidak dihapus permanen. */
export async function setCategoryActive(
  id: string,
  isActive: boolean,
): Promise<ServiceResult<{ id: string; name: string; isActive: boolean }>> {
  const category = await prisma.category.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!category) {
    return serviceError("Kategori tidak ditemukan.", { code: "NOT_FOUND" });
  }

  await prisma.category.update({ where: { id }, data: { isActive } });

  return serviceOk({ id: category.id, name: category.name, isActive });
}
