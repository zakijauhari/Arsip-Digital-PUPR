"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { serviceResultToFormState } from "@/lib/form-state";
import { serviceError, serviceOk } from "@/lib/service-result";
import type { FormState } from "@/lib/validation/auth";

function slugify(name: string) { return name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,''); }

export async function createDivisionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requirePermission(PERMISSIONS.DIVISION_MANAGE);
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { message: "Nama divisi wajib diisi." };
  const slug = slugify(name);
  const exists = await prisma.division.findUnique({ where: { slug }, select: { id: true } });
  if (exists) return { message: "Nama divisi sudah ada." };
  await prisma.division.create({ data: { name, slug } });
  revalidatePath("/divisi");
  return { ok: true, message: "Divisi berhasil ditambahkan." };
}

export async function toggleDivisionAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.DIVISION_MANAGE);
  const id = String(formData.get("id") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "true";
  if (!id) return;
  await prisma.division.update({ where: { id }, data: { isActive } });
  revalidatePath("/divisi");
}
