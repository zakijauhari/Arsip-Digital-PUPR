import "server-only";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";

export type AuthenticatedUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  /** Hanya untuk membuat penanda sesi; tidak pernah dikirim ke klien. */
  passwordHash: string;
};

/**
 * Verifikasi kredensial di server.
 * Mengembalikan null untuk SEMUA kasus gagal (tidak ditemukan, sandi salah,
 * atau akun nonaktif) sehingga pemanggil menampilkan pesan yang seragam.
 */
export async function authenticate(
  identifier: string,
  password: string,
): Promise<AuthenticatedUser | null> {
  const normalized = identifier.trim();

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ username: normalized }, { email: normalized.toLowerCase() }],
    },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      passwordHash: true,
    },
  });

  if (!user) return null;

  const passwordValid = await verifyPassword(user.passwordHash, password);
  if (!passwordValid) return null;
  if (!user.isActive) return null;

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    passwordHash: user.passwordHash,
  };
}
