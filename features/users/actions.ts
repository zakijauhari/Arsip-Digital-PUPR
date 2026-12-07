"use server";

import { revalidatePath } from "next/cache";
import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { requirePermission } from "@/lib/dal";
import { serviceResultToFormState } from "@/lib/form-state";
import { PERMISSIONS } from "@/lib/roles";
import {
  CreateUserSchema,
  ResetPasswordSchema,
  UpdateUserSchema,
} from "@/lib/validation/user";
import type { FormState } from "@/lib/validation/auth";
import {
  createUser,
  resetUserPassword,
  setUserActive,
  updateUser,
} from "@/server/user-service";

export async function createUserAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requirePermission(PERMISSIONS.USER_MANAGE);

  const parsed = CreateUserSchema.safeParse({
    name: formData.get("name") ?? "",
    username: formData.get("username") ?? "",
    email: formData.get("email") ?? "",
    role: formData.get("role") ?? "",
    password: formData.get("password") ?? "",
    isActive: formData.get("isActive") ?? "true",
  });
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const result = await createUser(parsed.data, actor.id);
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.USER_CREATE,
    userId: actor.id,
    entityType: "user",
    entityId: result.data.id,
    description: `Membuat akun "${result.data.username}" dengan peran ${parsed.data.role}.`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/pengguna");
  return {
    ok: true,
    message: `Akun "${result.data.username}" berhasil dibuat.`,
  };
}

export async function updateUserAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requirePermission(PERMISSIONS.USER_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Pengguna tidak dikenali." };

  const parsed = UpdateUserSchema.safeParse({
    name: formData.get("name") ?? "",
    username: formData.get("username") ?? "",
    email: formData.get("email") ?? "",
    role: formData.get("role") ?? "",
    isActive: formData.get("isActive") ?? "true",
  });
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const result = await updateUser(id, parsed.data, actor.id);
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.USER_UPDATE,
    userId: actor.id,
    entityType: "user",
    entityId: id,
    description: `Memperbarui akun "${result.data.username}".`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/pengguna");
  return { ok: true, message: "Data pengguna berhasil diperbarui." };
}

export async function setUserActiveAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requirePermission(PERMISSIONS.USER_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  const isActive = String(formData.get("isActive") ?? "") === "true";
  if (!id) return { message: "Pengguna tidak dikenali." };

  const result = await setUserActive(id, isActive, actor.id);
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: isActive ? ACTIONS.USER_ACTIVATE : ACTIONS.USER_DEACTIVATE,
    userId: actor.id,
    entityType: "user",
    entityId: id,
    description: `${isActive ? "Mengaktifkan" : "Menonaktifkan"} akun "${result.data.name}".`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/pengguna");
  return {
    ok: true,
    message: `Akun "${result.data.name}" ${isActive ? "diaktifkan" : "dinonaktifkan"}.`,
  };
}

export async function resetUserPasswordAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const actor = await requirePermission(PERMISSIONS.USER_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Pengguna tidak dikenali." };

  const parsed = ResetPasswordSchema.safeParse({
    password: formData.get("password") ?? "",
  });
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const result = await resetUserPassword(id, parsed.data.password, actor.id);
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.USER_PASSWORD_RESET,
    userId: actor.id,
    entityType: "user",
    entityId: id,
    description: `Mereset kata sandi akun "${result.data.username}".`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/pengguna");
  return {
    ok: true,
    message: `Kata sandi "${result.data.username}" berhasil direset.`,
  };
}
