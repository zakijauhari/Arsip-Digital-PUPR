import { hash, verify, type Options } from "@node-rs/argon2";

/**
 * Hashing kata sandi memakai Argon2id melalui library tepercaya.
 * Tidak ada implementasi kriptografi buatan sendiri.
 * Catatan: modul ini tidak menandai dirinya server-only agar bisa dipakai
 * oleh seed/test. Argon2 adalah modul native Node sehingga mustahil berjalan
 * di browser; modul ini hanya diimpor dari kode server, seed, dan test.
 */
// @node-rs/argon2 mengekspor `Algorithm` sebagai const enum yang tidak bisa
// diakses saat `isolatedModules` aktif; gunakan angka 2 (Argon2id) secara
// eksplisit agar tetap aman terhadap perubahan default library.
const ARGON2_OPTIONS: Options = {
  algorithm: 2 as Options["algorithm"], // Argon2id
  memoryCost: 19456, // ~19 MB
  timeCost: 2,
  parallelism: 1,
};

export async function hashPassword(plainPassword: string): Promise<string> {
  return hash(plainPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(
  passwordHash: string,
  plainPassword: string,
): Promise<boolean> {
  try {
    return await verify(passwordHash, plainPassword, ARGON2_OPTIONS);
  } catch {
    // Hash tidak valid / rusak: anggap verifikasi gagal.
    return false;
  }
}
