/**
 * Pemeriksaan integritas data awal (seed) ArsipDigital-PUPR.
 *
 * Memastikan:
 * - Akun demo tersedia (tanpa menampilkan kata sandi).
 * - Setiap dokumen contoh memiliki berkas fisik di penyimpanan privat.
 * - Ukuran berkas pada basis data cocok dengan berkas di disk.
 *
 * Jalankan: `npm run verify:seed`
 * Keluar dengan kode 1 bila ada ketidaksesuaian.
 */
import "dotenv/config";
import { stat } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const DATABASE_URL = process.env.DATABASE_URL ?? "file:./dev.db";
const STORAGE_ROOT = process.env.STORAGE_ROOT ?? "storage/private";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: DATABASE_URL }),
});

function storageRootPath(): string {
  return path.isAbsolute(STORAGE_ROOT)
    ? STORAGE_ROOT
    : path.join(process.cwd(), STORAGE_ROOT);
}

async function main(): Promise<void> {
  const problems: string[] = [];

  const [users, categories, documents] = await Promise.all([
    prisma.user.findMany({
      select: { name: true, username: true, role: true, isActive: true },
      orderBy: { username: "asc" },
    }),
    prisma.category.count(),
    prisma.document.findMany({
      select: {
        id: true,
        title: true,
        storagePath: true,
        fileSize: true,
        mimeType: true,
      },
    }),
  ]);

  console.log("Basis data:", DATABASE_URL);
  console.log(`Pengguna  : ${users.length}`);
  for (const user of users) {
    console.log(
      `  - ${user.username} (${user.role})${user.isActive ? "" : " [nonaktif]"}`,
    );
  }
  console.log(`Kategori  : ${categories}`);
  console.log(`Dokumen   : ${documents.length}`);

  const adminCount = users.filter(
    (user) => user.role === "admin" && user.isActive,
  ).length;
  if (adminCount < 1) {
    problems.push("Tidak ada administrator aktif.");
  }

  for (const document of documents) {
    const absolute = path.join(storageRootPath(), document.storagePath);
    try {
      const info = await stat(absolute);
      if (!info.isFile()) {
        problems.push(`Bukan berkas: ${document.storagePath}`);
      } else if (info.size !== document.fileSize) {
        problems.push(
          `Ukuran tidak cocok: ${document.storagePath} (disk ${info.size} vs db ${document.fileSize})`,
        );
      }
    } catch {
      problems.push(`Berkas hilang: ${document.storagePath}`);
    }
  }

  if (problems.length > 0) {
    console.error("\nKetidaksesuaian:");
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exitCode = 1;
  } else {
    console.log("\nOK: seluruh dokumen contoh memiliki berkas yang cocok.");
  }

  await prisma.$disconnect();
}

void main();
