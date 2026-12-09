import "server-only";
import { prisma } from "@/lib/prisma";
import { ROLES } from "@/lib/roles";
import { serviceError, serviceOk, type ServiceResult } from "@/lib/service-result";
import { hashPassword } from "@/lib/password";
import type { CreateUserInput, UpdateUserInput, UserFilterInput } from "@/lib/validation/user";

export async function listUsers(filter: UserFilterInput) {
  const where: any = {};
  if (filter.q) {
    where.OR = [
      { name: { contains: filter.q } },
      { username: { contains: filter.q } },
      { email: { contains: filter.q } },
    ];
  }
  if (filter.role && filter.role !== "all") where.role = filter.role;
  if (filter.status === "active") where.isActive = true;
  if (filter.status === "inactive") where.isActive = false;
  const page = Math.max(1, filter.page);
  const perPage = filter.perPage || 10;
  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * perPage, take: perPage, select: { id: true, name: true, username: true, email: true, role: true, isActive: true, lastLoginAt: true, divisionId: true, division: { select: { name: true } } } }),
  ]);
  return { items, total, page, perPage, pageCount: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({ where: { id }, select: { id: true, name: true, username: true, email: true, role: true, isActive: true, divisionId: true } });
}

async function ensureDivisionValid(role: string, divisionId: string | null) {
  if (role === ROLES.ARCHIVIST) {
    if (!divisionId) return "Divisi wajib dipilih untuk petugas.";
    const div = await prisma.division.findUnique({ where: { id: divisionId }, select: { id: true, isActive: true } });
    if (!div) return "Divisi tidak ditemukan.";
    if (!div.isActive) return "Divisi tidak aktif.";
  }
  return null;
}

export async function createUser(input: CreateUserInput, _actorId: string): Promise<ServiceResult<{ id: string; username: string }>> {
  const username = input.username.toLowerCase();
  const email = input.email.toLowerCase();
  const divisionId = input.role === ROLES.ARCHIVIST ? (input.divisionId || null) : null;
  const divErr = await ensureDivisionValid(input.role, divisionId);
  if (divErr) return serviceError(divErr, { fieldErrors: { divisionId: divErr } });
  const exists = await prisma.user.findFirst({ where: { OR: [{ username }, { email }] }, select: { id: true } });
  if (exists) return serviceError("Username atau email sudah digunakan.", { fieldErrors: { username: "Username/email sudah digunakan." } });
  const user = await prisma.user.create({ data: { name: input.name, username, email, role: input.role, divisionId, isActive: Boolean(input.isActive), passwordHash: await hashPassword(input.password) }, select: { id: true, username: true } });
  return serviceOk(user);
}

export async function updateUser(id: string, input: UpdateUserInput, actorId: string): Promise<ServiceResult<{ id: string; username: string }>> {
  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!existing) return serviceError("Pengguna tidak ditemukan.", { code: "NOT_FOUND" });
  const username = input.username.toLowerCase();
  const email = input.email.toLowerCase();
  const divisionId = input.role === ROLES.ARCHIVIST ? (input.divisionId || null) : null;
  const divErr = await ensureDivisionValid(input.role, divisionId);
  if (divErr) return serviceError(divErr, { fieldErrors: { divisionId: divErr } });
  const conflict = await prisma.user.findFirst({ where: { OR: [{ username }, { email }], NOT: { id } }, select: { id: true } });
  if (conflict) return serviceError("Username atau email sudah digunakan.", { fieldErrors: { username: "Username/email sudah digunakan." } });
  // prevent removing last active admin
  if (existing.role === ROLES.ADMIN && (input.role !== ROLES.ADMIN || !input.isActive)) {
    const otherAdmins = await prisma.user.count({ where: { role: ROLES.ADMIN, isActive: true, NOT: { id } } });
    if (otherAdmins === 0) return serviceError("Minimal satu administrator aktif harus tersisa.");
  }
  if (id === actorId && !input.isActive) return serviceError("Anda tidak dapat menonaktifkan akun sendiri.");
  const user = await prisma.user.update({ where: { id }, data: { name: input.name, username, email, role: input.role, divisionId, isActive: Boolean(input.isActive) }, select: { id: true, username: true } });
  return serviceOk(user);
}

export async function setUserActive(id: string, isActive: boolean, actorId: string): Promise<ServiceResult<{ id: string; name: string }>> {
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, role: true, isActive: true } });
  if (!user) return serviceError("Pengguna tidak ditemukan.", { code: "NOT_FOUND" });
  if (id === actorId && !isActive) return serviceError("Anda tidak dapat menonaktifkan akun sendiri.");
  if (user.role === ROLES.ADMIN && user.isActive && !isActive) {
    const otherAdmins = await prisma.user.count({ where: { role: ROLES.ADMIN, isActive: true, NOT: { id } } });
    if (otherAdmins === 0) return serviceError("Minimal satu administrator aktif harus tersisa.");
  }
  const updated = await prisma.user.update({ where: { id }, data: { isActive }, select: { id: true, name: true } });
  return serviceOk(updated);
}

export async function resetUserPassword(id: string, password: string, _actorId: string): Promise<ServiceResult<{ id: string; username: string }>> {
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, username: true } });
  if (!user) return serviceError("Pengguna tidak ditemukan.", { code: "NOT_FOUND" });
  await prisma.user.update({ where: { id }, data: { passwordHash: await hashPassword(password) } });
  return serviceOk({ id: user.id, username: user.username });
}
