import type { Role } from "@/lib/roles";

/**
 * Konstanta sesi dipisah dari lib/session.ts agar bisa diimpor oleh `proxy.ts`
 * (yang tidak boleh menarik `next/headers`).
 */
export const SESSION_COOKIE_NAME = "arsipdigital_session";

/**
 * Jumlah karakter awal hash kata sandi yang disimpan di dalam sesi.
 *
 * Nilai ini BUKAN rahasia yang berguna bagi penyerang (hash Argon2id tetap
 * tidak dapat dibalik) dan tidak menggantikan verifikasi kata sandi. Tujuannya
 * hanya "menandai versi" kata sandi: bila administrator mereset kata sandi
 * (atau pengguna mengubahnya), nilai penanda berubah sehingga sesi lama yang
 * masih aktif otomatis ditolak pada permintaan berikutnya (lihat lib/dal.ts).
 */
export const SESSION_PASSWORD_MARKER_LENGTH = 16;

/** Membuat penanda versi kata sandi dari hash. */
export function passwordMarker(passwordHash: string): string {
  return passwordHash.slice(0, SESSION_PASSWORD_MARKER_LENGTH);
}

export type SessionData = {
  userId?: string;
  username?: string;
  name?: string;
  role?: Role;
  /** Penanda versi kata sandi (lihat catatan di atas). */
  passwordMarker?: string;
};
