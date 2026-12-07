"use server";

import { redirect } from "next/navigation";
import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { createSession, destroySession, passwordMarker } from "@/lib/session";
import { getCurrentUser } from "@/lib/dal";
import { LoginSchema, type FormState } from "@/lib/validation/auth";
import { authenticate } from "@/server/auth-service";

const LOGIN_RATE_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };

export async function loginAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = LoginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const { identifier, password } = parsed.data;
  const ip = await getClientIp();
  const rateLimitKey = `login:${identifier.toLowerCase()}:${ip ?? "unknown"}`;
  const limit = checkRateLimit(rateLimitKey, LOGIN_RATE_LIMIT);

  if (!limit.allowed) {
    await logActivity({
      action: ACTIONS.LOGIN_FAILED,
      description: "Percobaan login ditolak karena melebihi batas percobaan.",
      ipAddress: ip,
    });
    return {
      message:
        "Terlalu banyak percobaan masuk. Silakan coba lagi beberapa menit kemudian.",
    };
  }

  const user = await authenticate(identifier, password);

  if (!user) {
    await logActivity({
      action: ACTIONS.LOGIN_FAILED,
      description: `Percobaan login gagal untuk "${identifier}".`,
      ipAddress: ip,
    });
    // Pesan generik: tidak mengungkap apakah akun terdaftar.
    return { message: "Username/email atau kata sandi salah." };
  }

  await createSession({
    userId: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    passwordMarker: passwordMarker(user.passwordHash),
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await logActivity({
    action: ACTIONS.LOGIN_SUCCESS,
    userId: user.id,
    entityType: "user",
    entityId: user.id,
    description: "Berhasil masuk ke aplikasi.",
    ipAddress: ip,
  });

  resetRateLimit(rateLimitKey);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  const ip = await getClientIp();

  if (user) {
    await logActivity({
      action: ACTIONS.LOGOUT,
      userId: user.id,
      entityType: "user",
      entityId: user.id,
      description: "Keluar dari aplikasi.",
      ipAddress: ip,
    });
  }

  await destroySession();
  redirect("/login");
}
