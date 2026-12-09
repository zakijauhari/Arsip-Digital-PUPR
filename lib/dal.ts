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
  divisionId: string | null;
  isActive: boolean;
  lastLoginAt: Date | null;
};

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
      divisionId: true,
      isActive: true,
      lastLoginAt: true,
      passwordHash: true,
    },
  });

  if (!user || !user.isActive || !isRole(user.role)) return null;

  if (!session.passwordMarker || session.passwordMarker !== passwordMarker(user.passwordHash)) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    divisionId: user.divisionId,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/forbidden");
  return user;
}

export { can as userHasPermission };
