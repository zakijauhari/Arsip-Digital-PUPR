import "server-only";
import { prisma } from "@/lib/prisma";
import { serviceError, serviceOk, type ServiceResult } from "@/lib/service-result";
import { hashPassword } from "@/lib/password";
import { ROLES, isRole } from "@/lib/roles";
import type {
  CreateUserInput,
  UpdateUserInput,
  UserFilterInput,
} from "@/lib/validation/user";
import { DEFAULT_PAGE_SIZE } from "@/lib/config";

export type UserListItem = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
};

export type UserListResult = {
  items: UserListItem[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
};

const USER_SELECT = {
  id: true,
  name: true,
  username: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

export async function listUsers(filter: UserFilterInput): Promise<UserListResult> {
  const page = Math.max(1, filter.page);
  const perPage = filter.perPage || DEFAULT_PAGE_SIZE;

  const and: Record<string, unknown>[] = [];
  const q = filter.q.trim();
  if (q) {
    and.push({
      OR: [
        { name: { contains: q } },
        { username: { contains: q } },
        { email: { contains: q } },
      ],
    });
  }
  if (filter.role !== "all" && isRole(filter.role)) {
    and.push({ role: filter.role });
  }
  if (filter.status === "active") and.push({ isActive: true });
  if (filter.status === "inactive") and.push({ isActive: false });

  const where = and.length ? { AND: and } : {};

  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      skip: (page - 1) * perPage,
      take: perPage,
      select: USER_SELECT,
    }),
  ]);

  return {
    items,
    total,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getUserById(id: string): Promise<UserListItem | null> {
  return prisma.user.findUnique({ where: { id }, select: USER_SELECT });
}

export async function countActiveAdmins(): Promise<number> {
  return prisma.user.count({ where: { role: ROLES.ADMIN, isActive: true } });
}

async function ensureUniqueIdentity(input: {
  username: string;
  email: string;
  excludeId?: string;
}): Promise<ServiceResult<never> | null> {
  const notSelf = input.excludeId ? { NOT: { id: input.excludeId } } : {};
  const [byUsername, byEmail] = await Promise.all([
    prisma.user.findFirst({
      where: { username: input.username, ...notSelf },
      select: { id: true },
    }),
    prisma.user.findFirst({
      where: { email: input.email, ...notSelf },
      select: { id: true },
    }),
  ]);

  if (byUsername && byEmail && byUsername.id === byEmail.id) {
    return serviceError("Username dan email sudah digunakan.", {
      fieldErrors: {
        username: "Username sudah digunakan.",
        email: "Email sudah digunakan.",
      },
      code: "CONFLICT",
    });
  }
  if (byUsername) {
    return serviceError("Username sudah digunakan.", {
      fieldErrors: { username: "Username sudah digunakan." },
      code: "CONFLICT",
    });
  }
  if (byEmail) {
    return serviceError("Email sudah digunakan.", {
      fieldErrors: { email: "Email sudah digunakan." },
      code: "CONFLICT",
    });
  }
  return null;
}

export async function createUser(
  input: CreateUserInput,
  actorId: string,
): Promise<ServiceResult<{ id: string; name: string; username: string }>> {
  const conflict = await ensureUniqueIdentity({
    username: input.username,
    email: input.email,
  });
  if (conflict) return conflict;

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      username: input.username,
      email: input.email,
      role: input.role,
      isActive: input.isActive,
      passwordHash,
    },
    select: { id: true, name: true, username: true },
  });

  void actorId; // dicatat oleh pemanggil (Server Action) melalui log aktivitas
  return serviceOk(user);
}

export async function updateUser(
  id: string,
  input: UpdateUserInput,
  actorId: string,
): Promise<ServiceResult<{ id: string; name: string; username: string }>> {
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, isActive: true },
  });
  if (!target) {
    return serviceError("Pengguna tidak ditemukan.", { code: "NOT_FOUND" });
  }

  if (id === actorId) {
    if (input.role !== target.role) {
      return serviceError("Anda tidak dapat mengubah peran akun Anda sendiri.", {
        fieldErrors: { role: "Peran akun sendiri tidak dapat diubah." },
      });
    }
    if (!input.isActive) {
      return serviceError("Anda tidak dapat menonaktifkan akun Anda sendiri.", {
        fieldErrors: { isActive: "Akun sendiri tidak dapat dinonaktifkan." },
      });
    }
  }

  // Lindungi agar tidak menghabiskan administrator aktif terakhir.
  if (target.role === ROLES.ADMIN && target.isActive) {
    const losesAdmin = input.role !== ROLES.ADMIN || !input.isActive;
    if (losesAdmin) {
      const admins = await countActiveAdmins();
      if (admins <= 1) {
        return serviceError(
          "Tindakan ditolak: minimal harus ada satu administrator aktif.",
          { code: "CONFLICT" },
        );
      }
    }
  }

  const conflict = await ensureUniqueIdentity({
    username: input.username,
    email: input.email,
    excludeId: id,
  });
  if (conflict) return conflict;

  const user = await prisma.user.update({
    where: { id },
    data: {
      name: input.name,
      username: input.username,
      email: input.email,
      role: input.role,
      isActive: input.isActive,
    },
    select: { id: true, name: true, username: true },
  });

  return serviceOk(user);
}

export async function setUserActive(
  id: string,
  isActive: boolean,
  actorId: string,
): Promise<ServiceResult<{ id: string; name: string; isActive: boolean }>> {
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, role: true },
  });
  if (!target) {
    return serviceError("Pengguna tidak ditemukan.", { code: "NOT_FOUND" });
  }
  if (id === actorId && !isActive) {
    return serviceError("Anda tidak dapat menonaktifkan akun Anda sendiri.");
  }
  if (target.role === ROLES.ADMIN && !isActive) {
    const admins = await countActiveAdmins();
    if (admins <= 1) {
      return serviceError(
        "Tindakan ditolak: minimal harus ada satu administrator aktif.",
        { code: "CONFLICT" },
      );
    }
  }

  await prisma.user.update({ where: { id }, data: { isActive } });
  return serviceOk({ id: target.id, name: target.name, isActive });
}

export async function resetUserPassword(
  id: string,
  password: string,
  actorId: string,
): Promise<ServiceResult<{ id: string; name: string; username: string }>> {
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, username: true },
  });
  if (!target) {
    return serviceError("Pengguna tidak ditemukan.", { code: "NOT_FOUND" });
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.update({ where: { id }, data: { passwordHash } });

  void actorId;
  return serviceOk(target);
}
