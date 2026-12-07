/**
 * Utilitas pengujian manual (dev only):
 * membuat cookie sesi iron-session yang valid untuk pengguna tertentu.
 * Jalankan: npx tsx scripts/make-session-cookie.ts <username>
 */
import "dotenv/config";
import { sealData } from "iron-session";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { passwordMarker } from "../lib/session-constants";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }),
});

async function main(): Promise<void> {
  const username = process.argv[2];
  if (!username) {
    console.error("pemakaian: npx tsx scripts/make-session-cookie.ts <username>");
    process.exit(1);
  }
  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true, name: true, username: true, role: true, passwordHash: true },
  });
  if (!user) {
    console.error(`pengguna '${username}' tidak ditemukan.`);
    process.exit(1);
  }
  const seal = await sealData(
    {
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      // Wajib agar cocok dengan pemeriksaan di lib/dal.ts.
      passwordMarker: passwordMarker(user.passwordHash),
    },
    { password: process.env.SESSION_SECRET! },
  );
  console.log(seal);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error("gagal:", error);
    await prisma.$disconnect();
    process.exit(1);
  });