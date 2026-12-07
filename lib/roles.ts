/**
 * Definisi peran pengguna dan matriks izin.
 * File ini murni (tanpa dependensi server) agar mudah diuji dan dipakai
 * baik di server maupun untuk keperluan tampilan.
 */

export const ROLES = {
  ADMIN: "admin",
  ARCHIVIST: "archivist",
  VIEWER: "viewer",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_VALUES: readonly Role[] = [
  ROLES.ADMIN,
  ROLES.ARCHIVIST,
  ROLES.VIEWER,
];

export const ROLE_LABELS: Record<Role, string> = {
  [ROLES.ADMIN]: "Administrator",
  [ROLES.ARCHIVIST]: "Petugas Arsip",
  [ROLES.VIEWER]: "Pimpinan / Viewer",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLE_VALUES as readonly string[]).includes(value);
}

/**
 * Daftar izin (permission) yang dipakai di seluruh aplikasi.
 * Otorisasi sebenarnya tetap diperiksa di server.
 */
export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard.view",
  DOCUMENT_VIEW: "document.view",
  DOCUMENT_DOWNLOAD: "document.download",
  DOCUMENT_CREATE: "document.create",
  DOCUMENT_EDIT: "document.edit",
  DOCUMENT_REPLACE_FILE: "document.replaceFile",
  DOCUMENT_ARCHIVE: "document.archive",
  CATEGORY_MANAGE: "category.manage",
  USER_MANAGE: "user.manage",
  ACTIVITY_LOG_VIEW: "activityLog.view",
  REPORT_VIEW: "report.view",
  SETTINGS_MANAGE: "settings.manage",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/**
 * Asumsi MVP (lihat docs/decisions.md):
 * - Petugas Arsip diberi izin membuat, mengubah, mengganti berkas, dan
 *   mengarsipkan dokumen (PRD menyebutkan "jika diizinkan").
 * - Manajemen akun, kategori, log, dan pengaturan khusus Administrator.
 * - Viewer hanya membaca/mengunduh dan melihat laporan.
 */
const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [ROLES.ADMIN]: Object.values(PERMISSIONS),
  [ROLES.ARCHIVIST]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.DOCUMENT_VIEW,
    PERMISSIONS.DOCUMENT_DOWNLOAD,
    PERMISSIONS.DOCUMENT_CREATE,
    PERMISSIONS.DOCUMENT_EDIT,
    PERMISSIONS.DOCUMENT_REPLACE_FILE,
    PERMISSIONS.DOCUMENT_ARCHIVE,
    PERMISSIONS.REPORT_VIEW,
  ],
  [ROLES.VIEWER]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.DOCUMENT_VIEW,
    PERMISSIONS.DOCUMENT_DOWNLOAD,
    PERMISSIONS.REPORT_VIEW,
  ],
};

export function permissionsForRole(role: Role): readonly Permission[] {
  // Salinan defensif agar konsumen tidak bisa memutasi tabel izin global.
  return [...ROLE_PERMISSIONS[role]];
}

export function can(role: Role | string | undefined | null, permission: Permission): boolean {
  if (!isRole(role)) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}
