/**
 * Mengosongkan konten arsip ArsipDigital-PUPR.
 *
 * Menghapus:
 * - Semua baris tabel `Document` (termasuk yang berstatus arsip/inaktif)
 *   beserta seluruh berkas fisiknya pada penyimpanan privat.
 * - Semua baris tabel `Category`.
 * - Log aktivitas yang terkait dokumen (entityType = "document") dan
 *   kategori (entityType = "category").
 *
 * Akun pengguna (User) TIDAK dihapus agar tetap bisa masuk dan menguji alur.
 *
 * Jalankan: `npm run db:clear-archive`
 */
import "dotenv/config";
import type { Dirent } from "node:fs";
import { readdir, rm, rmdir } from "node:fs/promises";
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

/** Pastikan path relatif tetap berada di dalam root penyimpanan. */
function absoluteStoragePath(relativePath: string): string {
  const root = path.resolve(storageRootPath());
  const resolved = path.resolve(root, relativePath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error(`Path penyimpanan tidak valid: ${relativePath}`);
  }
  return resolved;
}

/** Hapus direktori kosong secara rekursif (dari dalam ke luar). */
async function removeEmptyDirs(dir: string, root: string): Promise<void> {
  let entries: Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      await removeEmptyDirs(path.join(dir, entry.name), root);
    }
  }
  // Root penyimpanan dipertahankan; hanya sub-direktori kosong yang dihapus.
  if (dir === root) return;
  try {
    await rmdir(dir);
  } catch {
    // Biarkan bila masih berisi berkas.
  }
}

async function main(): Promise<void> {
  const [documents, categories] = await Promise.all([
    prisma.document.findMany({ select: { id: true, storagePath: true } }),
    prisma.category.count(),
  ]);

  console.log("Basis data  :", DATABASE_URL);
  console.log("Dokumen     :", documents.length);
  console.log("Kategori    :", categories);

  let deletedFiles = 0;
  for (const document of documents) {
    try {
      await rm(absoluteStoragePath(document.storagePath), { force: true });
      deletedFiles += 1;
    } catch (error) {
      console.error(
        `  ! gagal menghapus berkas ${document.storagePath}:`,
        error,
      );
    }
  }

  // Dokumen lebih dulu (kategori membatasi penghapusan lewat relasi).
  const removedDocuments = await prisma.document.deleteMany({});
  const removedCategories = await prisma.category.deleteMany({});
  const removedLogs = await prisma.activityLog.deleteMany({
    where: { entityType: { in: ["document", "category"] } },
  });

  await removeEmptyDirs(storageRootPath(), storageRootPath());

  console.log("Berkas dihapus      :", deletedFiles);
  console.log("Dokumen dihapus     :", removedDocuments.count);
  console.log("Kategori dihapus    :", removedCategories.count);
  console.log("Log arsip dihapus   :", removedLogs.count);

  const [remainingDocs, remainingCategories, remainingLogs, users] =
    await Promise.all([
      prisma.document.count(),
      prisma.category.count(),
      prisma.activityLog.count(),
      prisma.user.count(),
    ]);

  console.log("Sisa dokumen        :", remainingDocs);
  console.log("Sisa kategori       :", remainingCategories);
  console.log("Sisa log aktivitas  :", remainingLogs, "(auth/pengguna/laporan)");
  console.log("Pengguna dipertahankan:", users);

  await prisma.$disconnect();
}

void main();
