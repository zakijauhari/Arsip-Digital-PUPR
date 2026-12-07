import { describe, expect, it } from "vitest";
import {
  can,
  isRole,
  permissionsForRole,
  PERMISSIONS,
  ROLES,
} from "@/lib/roles";

describe("lib/roles", () => {
  it("mengenali nilai role yang valid", () => {
    expect(isRole("admin")).toBe(true);
    expect(isRole("archivist")).toBe(true);
    expect(isRole("viewer")).toBe(true);
    expect(isRole("superadmin")).toBe(false);
    expect(isRole(undefined)).toBe(false);
    expect(isRole(0)).toBe(false);
  });

  it("memberi izin penuh kepada admin", () => {
    for (const permission of Object.values(PERMISSIONS)) {
      expect(can(ROLES.ADMIN, permission), permission).toBe(true);
    }
  });

  it("petugas arsip dapat mengelola dokumen tapi tidak mengelola akun", () => {
    expect(can(ROLES.ARCHIVIST, PERMISSIONS.DOCUMENT_CREATE)).toBe(true);
    expect(can(ROLES.ARCHIVIST, PERMISSIONS.DOCUMENT_EDIT)).toBe(true);
    expect(can(ROLES.ARCHIVIST, PERMISSIONS.DOCUMENT_ARCHIVE)).toBe(true);
    expect(can(ROLES.ARCHIVIST, PERMISSIONS.USER_MANAGE)).toBe(false);
    expect(can(ROLES.ARCHIVIST, PERMISSIONS.CATEGORY_MANAGE)).toBe(false);
    expect(can(ROLES.ARCHIVIST, PERMISSIONS.ACTIVITY_LOG_VIEW)).toBe(false);
  });

  it("viewer hanya bisa membaca dan melihat laporan", () => {
    expect(can(ROLES.VIEWER, PERMISSIONS.DOCUMENT_VIEW)).toBe(true);
    expect(can(ROLES.VIEWER, PERMISSIONS.DOCUMENT_DOWNLOAD)).toBe(true);
    expect(can(ROLES.VIEWER, PERMISSIONS.REPORT_VIEW)).toBe(true);
    expect(can(ROLES.VIEWER, PERMISSIONS.DOCUMENT_CREATE)).toBe(false);
    expect(can(ROLES.VIEWER, PERMISSIONS.USER_MANAGE)).toBe(false);
  });

  it("menolak role yang tidak dikenal", () => {
    expect(can("hacker", PERMISSIONS.DOCUMENT_VIEW)).toBe(false);
    expect(can(null, PERMISSIONS.DOCUMENT_VIEW)).toBe(false);
  });

  it("menghasilkan daftar izin tanpa mutasi antar panggilan", () => {
    const first = permissionsForRole(ROLES.VIEWER);
    const second = permissionsForRole(ROLES.VIEWER);
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
  });
});