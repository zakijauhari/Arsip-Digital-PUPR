import "server-only";
import { prisma } from "@/lib/prisma";
import { serviceError, serviceOk, type ServiceResult } from "@/lib/service-result";
import { slugify } from "@/lib/slug";

export async function listActiveCategoryOptions() {
  return prisma.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } });
}
export async function listCategories(opts?: { includeInactive?: boolean }) {
  const where = opts?.includeInactive ? {} : { isActive: true };
  return prisma.category.findMany({ where, orderBy: { name: "asc" }, select: { id: true, name: true, slug: true, description: true, isActive: true, createdAt: true, _count: { select: { documents: true } } } });
}
export async function getCategoryById(id: string) {
  return prisma.category.findUnique({ where: { id }, select: { id: true, name: true, slug: true, description: true, isActive: true, createdAt: true, _count: { select: { documents: true } } } });
}
export async function createCategory(input: { name: string; description?: string }, actorId: string): Promise<ServiceResult<{ id: string; name: string }>> {
  const name = input.name.trim(); if (!name) return serviceError("Nama kategori wajib diisi.", { fieldErrors: { name: "Nama kategori wajib diisi." } });
  const slug = slugify(name); const exists = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
  if (exists) return serviceError("Nama kategori sudah ada.", { fieldErrors: { name: "Nama kategori sudah ada." } });
  const cat = await prisma.category.create({ data: { name, slug, description: input.description?.trim() || null, createdById: actorId }, select: { id: true, name: true } });
  return serviceOk(cat);
}
export async function updateCategory(id: string, input: { name: string; description?: string }): Promise<ServiceResult<{ id: string; name: string }>> {
  const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } }); if (!existing) return serviceError("Kategori tidak ditemukan.", { code: "NOT_FOUND" });
  const name = input.name.trim(); if (!name) return serviceError("Nama kategori wajib diisi.", { fieldErrors: { name: "Nama kategori wajib diisi." } });
  const slug = slugify(name); const conflict = await prisma.category.findFirst({ where: { slug, NOT: { id } }, select: { id: true } });
  if (conflict) return serviceError("Nama kategori sudah ada.", { fieldErrors: { name: "Nama kategori sudah ada." } });
  const cat = await prisma.category.update({ where: { id }, data: { name, slug, description: input.description?.trim() || null }, select: { id: true, name: true } });
  return serviceOk(cat);
}
export async function setCategoryActive(id: string, isActive: boolean): Promise<ServiceResult<{ id: string; name: string; isActive: boolean }>> {
  const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } }); if (!existing) return serviceError("Kategori tidak ditemukan.", { code: "NOT_FOUND" });
  const cat = await prisma.category.update({ where: { id }, data: { isActive }, select: { id: true, name: true, isActive: true } });
  return serviceOk(cat);
}
