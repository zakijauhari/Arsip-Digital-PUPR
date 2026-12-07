"use server";

import { revalidatePath } from "next/cache";
import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { requirePermission } from "@/lib/dal";
import { serviceResultToFormState } from "@/lib/form-state";
import { PERMISSIONS } from "@/lib/roles";
import { CategorySchema } from "@/lib/validation/category";
import type { FormState } from "@/lib/validation/auth";
import {
  createCategory,
  setCategoryActive,
  updateCategory,
} from "@/server/category-service";

function parseCategory(formData: FormData) {
  return CategorySchema.safeParse({
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? "",
  });
}

export async function createCategoryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.CATEGORY_MANAGE);

  const parsed = parseCategory(formData);
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const result = await createCategory(parsed.data, user.id);
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.CATEGORY_CREATE,
    userId: user.id,
    entityType: "category",
    entityId: result.data.id,
    description: `Membuat kategori "${parsed.data.name}".`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/kategori");
  return { ok: true, message: `Kategori "${parsed.data.name}" berhasil dibuat.` };
}

export async function updateCategoryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.CATEGORY_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Kategori tidak dikenali." };

  const parsed = parseCategory(formData);
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const result = await updateCategory(id, parsed.data);
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.CATEGORY_UPDATE,
    userId: user.id,
    entityType: "category",
    entityId: id,
    description: `Mengubah kategori menjadi "${parsed.data.name}".`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/kategori");
  return { ok: true, message: "Kategori berhasil diperbarui." };
}

export async function setCategoryActiveAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.CATEGORY_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  const isActive = String(formData.get("isActive") ?? "") === "true";
  if (!id) return { message: "Kategori tidak dikenali." };

  const result = await setCategoryActive(id, isActive);
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: isActive ? ACTIONS.CATEGORY_ACTIVATE : ACTIONS.CATEGORY_DEACTIVATE,
    userId: user.id,
    entityType: "category",
    entityId: id,
    description: `${isActive ? "Mengaktifkan" : "Menonaktifkan"} kategori "${result.data.name}".`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/kategori");
  return {
    ok: true,
    message: `Kategori "${result.data.name}" ${isActive ? "diaktifkan" : "dinonaktifkan"}.`,
  };
}
