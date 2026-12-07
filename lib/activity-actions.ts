/**
 * Daftar tindakan aktivitas beserta labelnya.
 *
 * File ini TIDAK mengimpor dependensi server sehingga aman dipakai di
 * komponen klien maupun server. Jangan pernah mencatat kata sandi, token,
 * atau isi berkas dokumen ke dalam aktivitas (lihat prd.md §5.9).
 */

export const ACTIONS = {
  LOGIN_SUCCESS: "auth.login.success",
  LOGIN_FAILED: "auth.login.failed",
  LOGOUT: "auth.logout",
  PASSWORD_CHANGE_SUCCESS: "auth.password.success",
  PASSWORD_CHANGE_FAILED: "auth.password.failed",

  DOCUMENT_CREATE: "document.create",
  DOCUMENT_UPDATE: "document.update",
  DOCUMENT_REPLACE_FILE: "document.replaceFile",
  DOCUMENT_ARCHIVE: "document.archive",
  DOCUMENT_RESTORE: "document.restore",
  DOCUMENT_DOWNLOAD: "document.download",
  DOCUMENT_PREVIEW: "document.preview",

  CATEGORY_CREATE: "category.create",
  CATEGORY_UPDATE: "category.update",
  CATEGORY_ACTIVATE: "category.activate",
  CATEGORY_DEACTIVATE: "category.deactivate",

  USER_CREATE: "user.create",
  USER_UPDATE: "user.update",
  USER_ACTIVATE: "user.activate",
  USER_DEACTIVATE: "user.deactivate",
  USER_PASSWORD_RESET: "user.password.reset",

  PROFILE_UPDATE: "profile.update",
  REPORT_EXPORT: "report.export",
} as const;

export type ActivityAction = (typeof ACTIONS)[keyof typeof ACTIONS];

export const ACTION_LABELS: Record<string, string> = {
  [ACTIONS.LOGIN_SUCCESS]: "Berhasil masuk",
  [ACTIONS.LOGIN_FAILED]: "Percobaan masuk gagal",
  [ACTIONS.LOGOUT]: "Keluar aplikasi",
  [ACTIONS.PASSWORD_CHANGE_SUCCESS]: "Kata sandi diubah",
  [ACTIONS.PASSWORD_CHANGE_FAILED]: "Ubah kata sandi gagal",

  [ACTIONS.DOCUMENT_CREATE]: "Dokumen ditambahkan",
  [ACTIONS.DOCUMENT_UPDATE]: "Metadata dokumen diubah",
  [ACTIONS.DOCUMENT_REPLACE_FILE]: "Berkas dokumen diganti",
  [ACTIONS.DOCUMENT_ARCHIVE]: "Dokumen diarsipkan",
  [ACTIONS.DOCUMENT_RESTORE]: "Dokumen dipulihkan",
  [ACTIONS.DOCUMENT_DOWNLOAD]: "Berkas dokumen diunduh",
  [ACTIONS.DOCUMENT_PREVIEW]: "Berkas dokumen dipratinjau",

  [ACTIONS.CATEGORY_CREATE]: "Kategori dibuat",
  [ACTIONS.CATEGORY_UPDATE]: "Kategori diubah",
  [ACTIONS.CATEGORY_ACTIVATE]: "Kategori diaktifkan",
  [ACTIONS.CATEGORY_DEACTIVATE]: "Kategori dinonaktifkan",

  [ACTIONS.USER_CREATE]: "Akun pengguna dibuat",
  [ACTIONS.USER_UPDATE]: "Akun pengguna diubah",
  [ACTIONS.USER_ACTIVATE]: "Akun pengguna diaktifkan",
  [ACTIONS.USER_DEACTIVATE]: "Akun pengguna dinonaktifkan",
  [ACTIONS.USER_PASSWORD_RESET]: "Kata sandi pengguna direset",

  [ACTIONS.PROFILE_UPDATE]: "Profil diperbarui",
  [ACTIONS.REPORT_EXPORT]: "Laporan diekspor",
};

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

/** Kategori tindakan untuk pengelompokan filter log. */
export const ACTION_GROUPS: Record<string, string> = {
  auth: "Autentikasi",
  document: "Dokumen",
  category: "Kategori",
  user: "Pengguna",
  profile: "Profil",
  report: "Laporan",
};

export function actionGroup(action: string): string {
  const prefix = action.split(".")[0];
  return ACTION_GROUPS[prefix] ?? "Lainnya";
}
