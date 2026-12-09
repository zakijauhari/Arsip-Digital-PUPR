import { PERMISSIONS, can, type Permission, type Role } from "@/lib/roles";

export type NavIcon = "dashboard" | "documents" | "myDocuments" | "review" | "categories" | "divisions" | "reports" | "users" | "logs" | "profile";
export type NavItem = { href: string; label: string; icon: NavIcon; permission: Permission };

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard", permission: PERMISSIONS.DASHBOARD_VIEW },
  { href: "/dokumen", label: "Dokumen", icon: "documents", permission: PERMISSIONS.DOCUMENT_VIEW },
  { href: "/dokumen?scope=mine", label: "Dokumen Saya", icon: "myDocuments", permission: PERMISSIONS.DOCUMENT_CREATE },
  { href: "/review", label: "Perlu Review", icon: "review", permission: PERMISSIONS.DOCUMENT_REVIEW_DECIDE },
  { href: "/kategori", label: "Kategori Dokumen", icon: "categories", permission: PERMISSIONS.CATEGORY_MANAGE },
  { href: "/divisi", label: "Divisi", icon: "divisions", permission: PERMISSIONS.DIVISION_MANAGE },
  { href: "/laporan", label: "Laporan", icon: "reports", permission: PERMISSIONS.REPORT_VIEW },
  { href: "/pengguna", label: "Manajemen Pengguna", icon: "users", permission: PERMISSIONS.USER_MANAGE },
  { href: "/log-aktivitas", label: "Log Aktivitas", icon: "logs", permission: PERMISSIONS.ACTIVITY_LOG_VIEW },
  { href: "/profil", label: "Profil", icon: "profile", permission: PERMISSIONS.DASHBOARD_VIEW },
];

export function visibleNavItems(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => can(role, item.permission));
}
