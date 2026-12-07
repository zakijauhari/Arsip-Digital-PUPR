import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_EXTENSIONS,
  MAX_UPLOAD_BYTES,
  MIME_BY_EXTENSION,
  type AllowedExtension,
} from "@/lib/config";

/**
 * Penyimpanan berkas privat (prd.md §7).
 *
 * - Berkas TIDAK pernah diletakkan di `public/`.
 * - Nama fisik berupa UUID sehingga tidak bisa ditebak.
 * - Nama asli hanya disimpan sebagai metadata yang sudah dinormalisasi.
 * - Semua unduh/pratinjau lewat route server yang memeriksa izin.
 *
 * Nilai default root dapat diganti lewat env `STORAGE_ROOT` (mis. ke object
 * storage pada tahap lanjutan).
 */

const STORAGE_ROOT = process.env.STORAGE_ROOT ?? "storage/private";

const ALLOWED_EXT_SET = new Set<string>(ALLOWED_EXTENSIONS);

export function storageRootPath(): string {
  return path.isAbsolute(STORAGE_ROOT)
    ? STORAGE_ROOT
    : path.join(/* turbopackIgnore: true */ process.cwd(), STORAGE_ROOT);
}

/** Normalisasi nama berkas asli: buang path, karakter kontrol, dan pemisah. */
export function sanitizeFileName(input: string): string {
  const base = (input ?? "").split(/[\\/]/).pop() ?? "berkas";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\.+$/, "")
    .trim();
  const safe = cleaned.length > 0 ? cleaned : "berkas";
  return safe.slice(0, 180);
}

export function extensionOf(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx < 0) return "";
  return fileName.slice(idx + 1).toLowerCase();
}

function isZipSignature(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  const b0 = buffer[0];
  const b1 = buffer[1];
  const b2 = buffer[2];
  const b3 = buffer[3];
  return (
    b0 === 0x50 &&
    b1 === 0x4b &&
    ((b2 === 0x03 && b3 === 0x04) ||
      (b2 === 0x05 && b3 === 0x06) ||
      (b2 === 0x07 && b3 === 0x08))
  );
}

/**
 * Menebak MIME berdasarkan signature (magic bytes). Tidak memercayai
 * `Content-Type` dari peramban (prd.md §7.2).
 *
 * - PDF/PNG/JPEG dikenali dari signature awalnya.
 * - DOCX/XLSX sama-sama arsip ZIP; untuk membedakannya kami memeriksa entri
 *   internal (`word/` atau `xl/`) yang tersimpan apa adanya pada header ZIP.
 *   Ini heuristik yang cukup untuk menolak ZIP biasa, bukan pemeriksaan
 *   keamanan menyeluruh.
 */
export function detectMimeFromSignature(
  buffer: Buffer,
  extension: string,
): string | null {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("latin1") === "%PDF-") {
    return MIME_BY_EXTENSION.pdf;
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return MIME_BY_EXTENSION.png;
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return MIME_BY_EXTENSION.jpg;
  }
  if (isZipSignature(buffer)) {
    if (extension === "docx" && buffer.includes(Buffer.from("word/"))) {
      return MIME_BY_EXTENSION.docx;
    }
    if (extension === "xlsx" && buffer.includes(Buffer.from("xl/"))) {
      return MIME_BY_EXTENSION.xlsx;
    }
    return null;
  }
  return null;
}

export type ValidatedFile = {
  buffer: Buffer;
  originalFileName: string;
  extension: AllowedExtension;
  mimeType: string;
  size: number;
};

export type FileValidationResult =
  | { ok: true; file: ValidatedFile }
  | { ok: false; message: string };

/** Validasi lengkap berkas unggahan: ekstensi, ukuran, dan signature. */
export async function validateUpload(
  file: unknown,
): Promise<FileValidationResult> {
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Berkas dokumen wajib diunggah." };
  }

  const originalFileName = sanitizeFileName(file.name || "berkas");
  const extension = extensionOf(originalFileName);

  if (!extension || !ALLOWED_EXT_SET.has(extension)) {
    return {
      ok: false,
      message:
        "Jenis berkas tidak diizinkan. Gunakan PDF, DOCX, XLSX, JPG, JPEG, atau PNG.",
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: "Ukuran berkas melebihi batas 10 MB." };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.byteLength === 0) {
    return { ok: false, message: "Berkas kosong tidak dapat diunggah." };
  }
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    return { ok: false, message: "Ukuran berkas melebihi batas 10 MB." };
  }

  const detected = detectMimeFromSignature(buffer, extension);
  const expected = MIME_BY_EXTENSION[extension as AllowedExtension];

  if (!detected) {
    return {
      ok: false,
      message:
        "Isi berkas tidak sesuai dengan jenis yang diizinkan. Pastikan berkas benar-benar PDF/DOCX/XLSX/JPG/PNG.",
    };
  }

  if (detected !== expected) {
    return {
      ok: false,
      message:
        "Ekstensi berkas tidak cocok dengan isinya. Unggah berkas dengan format yang benar.",
    };
  }

  return {
    ok: true,
    file: {
      buffer,
      originalFileName,
      extension: extension as AllowedExtension,
      mimeType: detected,
      size: buffer.byteLength,
    },
  };
}

export type StoredFile = {
  storedFileName: string;
  storagePath: string;
};

/** Menyimpan berkas dengan nama acak pada struktur tahun/bulan. */
export async function savePrivateFile(
  buffer: Buffer,
  extension: string,
): Promise<StoredFile> {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const storedFileName = `${randomUUID()}.${extension}`;
  const relativeDir = path.join(/* turbopackIgnore: true */ year, month);
  const relativePath = path.join(/* turbopackIgnore: true */ relativeDir, storedFileName);

  const absoluteDir = path.join(/* turbopackIgnore: true */ storageRootPath(), relativeDir);
  await mkdir(absoluteDir, { recursive: true });
  await writeFile(
    path.join(/* turbopackIgnore: true */ absoluteDir, storedFileName),
    buffer,
  );

  return { storedFileName, storagePath: relativePath };
}

function absoluteStoragePath(relativePath: string): string {
  const root = path.resolve(/* turbopackIgnore: true */ storageRootPath());
  const resolved = path.resolve(/* turbopackIgnore: true */ root, relativePath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error("Path penyimpanan tidak valid.");
  }
  return resolved;
}

export async function readPrivateFile(storagePath: string): Promise<Buffer> {
  return readFile(absoluteStoragePath(storagePath));
}

export async function deletePrivateFile(storagePath: string): Promise<void> {
  try {
    await rm(absoluteStoragePath(storagePath), { force: true });
  } catch (error) {
    console.error("[storage] gagal menghapus berkas:", error);
  }
}

export async function privateFileExists(storagePath: string): Promise<boolean> {
  try {
    const info = await stat(absoluteStoragePath(storagePath));
    return info.isFile();
  } catch {
    return false;
  }
}
