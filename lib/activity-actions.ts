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
  DOCUMENT_SUBMIT_REVIEW: "document.review.submit",
  DOCUMENT_APPROVE: "document.review.approve",
  DOCUMENT_REQUEST_CHANGES: "document.review.request_changes",
  DOCUMENT_REJECT: "document.review.reject",
  DOCUMENT_COMMENT: "document.comment",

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
  [ACTIONS.DOCUMENT_SUBMIT_REVIEW]: "Dokumen diajukan review",
  [ACTIONS.DOCUMENT_APPROVE]: "Dokumen disetujui",
  [ACTIONS.DOCUMENT_REQUEST_CHANGES]: "Dokumen diminta revisi",
  [ACTIONS.DOCUMENT_REJECT]: "Dokumen ditolak",
  [ACTIONS.DOCUMENT_COMMENT]: "Komentar dokumen",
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

export function actionLabel(action: string): string { return ACTION_LABELS[action] ?? action; }
export const ACTION_GROUPS: Record<string, string> = { auth: "Autentikasi", document: "Dokumen", category: "Kategori", user: "Pengguna", profile: "Profil", report: "Laporan" };
export function actionGroup(action: string): string { return ACTION_GROUPS[action.split(".")[0]] ?? "Lainnya"; }
