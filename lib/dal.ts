import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { passwordMarker } from "@/lib/session-constants";
import { can, isRole, type Permission, type Role } from "@/lib/roles";

export type CurrentUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: Date | null;
};

/**
 * Data Access Layer: verifikasi sesi + ambil data pengguna terkini dari
 * database. Mengembalikan null bila tidak ada sesi valid / akun nonaktif
 * / kata sandi sudah berubah sejak sesi dibuat.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  if (!session.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      passwordHash: true,
    },
  });

  if (!user || !user.isActive || !isRole(user.role)) return null;

  // Sesi lama otomatis ditolak bila kata sandi telah berubah/direset.
  if (
    !session.passwordMarker ||
    session.passwordMarker !== passwordMarker(user.passwordHash)
  ) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  };
});

/** Untuk halaman: arahkan ke /login bila belum terautentikasi. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Untuk halaman: arahkan ke /forbidden bila izin tidak cukup. */
export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/forbidden");
  return user;
}

export { can as userHasPermission };
