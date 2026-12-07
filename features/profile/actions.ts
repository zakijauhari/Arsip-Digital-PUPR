"use server";

import { revalidatePath } from "next/cache";
import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { getCurrentUser } from "@/lib/dal";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { createSession, passwordMarker } from "@/lib/session";
import { ChangePasswordSchema, type FormState } from "@/lib/validation/auth";
import { ProfileSchema } from "@/lib/validation/user";

export async function changePasswordAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const parsed = ChangePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const { currentPassword, newPassword } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { id: currentUser.id },
    select: { passwordHash: true },
  });

  if (!user) {
    return { message: "Akun tidak ditemukan." };
  }

  const currentValid = await verifyPassword(user.passwordHash, currentPassword);
  const ip = await getClientIp();

  if (!currentValid) {
    await logActivity({
      action: ACTIONS.PASSWORD_CHANGE_FAILED,
      userId: currentUser.id,
      entityType: "user",
      entityId: currentUser.id,
      description: "Percobaan ubah kata sandi dengan kata sandi saat ini salah.",
      ipAddress: ip,
    });
    return {
      errors: { currentPassword: ["Kata sandi saat ini tidak sesuai."] },
    };
  }

  const newHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: currentUser.id },
    data: { passwordHash: newHash },
  });

  // Perbarui penanda sesi agar sesi yang sedang dipakai tetap valid,
  // sementara sesi lain (perangkat lain) otomatis ditolak.
  await createSession({
    userId: currentUser.id,
    username: currentUser.username,
    name: currentUser.name,
    role: currentUser.role,
    passwordMarker: passwordMarker(newHash),
  });

  await logActivity({
    action: ACTIONS.PASSWORD_CHANGE_SUCCESS,
    userId: currentUser.id,
    entityType: "user",
    entityId: currentUser.id,
    description: "Kata sandi berhasil diubah.",
    ipAddress: ip,
  });

  return { ok: true, message: "Kata sandi berhasil diubah." };
}

export async function updateProfileAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const parsed = ProfileSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const { name, email } = parsed.data;

  const duplicate = await prisma.user.findFirst({
    where: { email, NOT: { id: currentUser.id } },
    select: { id: true },
  });
  if (duplicate) {
    return { errors: { email: ["Email sudah digunakan akun lain."] } };
  }

  await prisma.user.update({
    where: { id: currentUser.id },
    data: { name, email },
  });

  await logActivity({
    action: ACTIONS.PROFILE_UPDATE,
    userId: currentUser.id,
    entityType: "user",
    entityId: currentUser.id,
    description: "Memperbarui nama/email profil.",
    ipAddress: await getClientIp(),
  });

  revalidatePath("/profil");
  return { ok: true, message: "Profil berhasil diperbarui." };
}
