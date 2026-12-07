import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { DocumentFilterSchema, type DocumentMetadataInput } from "@/lib/validation/document";
import { ReportFilterSchema } from "@/lib/validation/report";
import { ActivityLogFilterSchema } from "@/lib/validation/activity";
import { ROLES } from "@/lib/roles";
import { deletePrivateFile, readPrivateFile, validateUpload } from "@/lib/storage";
import {
  createCategory,
  listCategories,
  setCategoryActive,
  updateCategory,
} from "@/server/category-service";
import {
  archiveDocument,
  createDocument,
  getDashboardSummary,
  getDocumentDetail,
  listDocuments,
  replaceDocumentFile,
  restoreDocument,
  updateDocumentMetadata,
} from "@/server/document-service";
import {
  createUser,
  resetUserPassword,
  setUserActive,
  updateUser,
} from "@/server/user-service";
import { getReport } from "@/server/report-service";
import { listActivityLogs } from "@/server/activity-log-service";
import { verifyPassword } from "@/lib/password";

const suffix = Date.now().toString(36);

const created = {
  categoryIds: [] as string[],
  documentIds: [] as string[],
  userIds: [] as string[],
  storagePaths: [] as string[],
};

let adminId = "";
let petugasId = "";

function pdfFile(name: string, marker = "TEST"): File {
  const body = `%PDF-1.4\n% ${marker}\n${"x".repeat(64)}\n%%EOF`;
  return new File([new TextEncoder().encode(body)], name, { type: "application/pdf" });
}

beforeAll(async () => {
  const admin = await prisma.user.findUnique({
    where: { username: process.env.SEED_ADMIN_USERNAME?.toLowerCase() ?? "admin" },
    select: { id: true },
  });
  const petugas = await prisma.user.findUnique({
    where: { username: "petugas" },
    select: { id: true },
  });
  adminId = admin?.id ?? "";
  petugasId = petugas?.id ?? "";
});

afterAll(async () => {
  // Bersihkan data uji agar database pengembangan tetap konsisten.
  if (created.documentIds.length) {
    await prisma.document.deleteMany({ where: { id: { in: created.documentIds } } });
  }
  if (created.categoryIds.length) {
    await prisma.category.deleteMany({ where: { id: { in: created.categoryIds } } });
  }
  if (created.userIds.length) {
    await prisma.user.deleteMany({ where: { id: { in: created.userIds } } });
  }
  for (const storagePath of created.storagePaths) {
    await deletePrivateFile(storagePath);
  }
  await prisma.$disconnect();
});

describe("integrasi service: kategori", () => {
  it("membuat, mendeteksi duplikat, mengubah, dan menonaktifkan kategori", async () => {
    const name = `Kategori Uji ${suffix}`;

    const created1 = await createCategory({ name, description: "dibuat test" }, adminId);
    expect(created1.ok).toBe(true);
    if (!created1.ok) return;
    created.categoryIds.push(created1.data.id);

    const duplicate = await createCategory({ name, description: "" }, adminId);
    expect(duplicate.ok).toBe(false);

    const updated = await updateCategory(created1.data.id, {
      name: `${name} (diubah)`,
      description: "diperbarui",
    });
    expect(updated.ok).toBe(true);

    const off = await setCategoryActive(created1.data.id, false);
    expect(off.ok).toBe(true);

    const all = await listCategories({ includeInactive: true });
    const found = all.find((category) => category.id === created1.data.id);
    expect(found?.isActive).toBe(false);
    expect(found?.documentCount).toBe(0);
  });
});

describe("integrasi service: dokumen", () => {
  let categoryId = "";
  let documentId = "";

  it("menyiapkan kategori aktif untuk dokumen", async () => {
    const result = await createCategory(
      { name: `Kategori Dokumen Uji ${suffix}`, description: "" },
      adminId,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    categoryId = result.data.id;
    created.categoryIds.push(categoryId);
  });

  function metadata(overrides: Partial<DocumentMetadataInput> = {}): DocumentMetadataInput {
    return {
      documentNumber: `UJI/${suffix}`,
      title: `Dokumen Uji ${suffix}`,
      categoryId,
      documentType: "uji",
      documentDate: "2026-05-01",
      receivedDate: "",
      unitName: "Unit Uji",
      sender: "Pengirim Uji",
      recipient: "Penerima Uji",
      description: "Dokumen untuk pengujian otomatis.",
      tags: "uji,otomatis",
      note: "catatan uji",
      accessLevel: "internal",
      ...overrides,
    };
  }

  it("menolak berkas dengan tipe tidak diizinkan", async () => {
    const upload = await validateUpload(new File([new Uint8Array([1, 2, 3])], "jahat.exe"));
    expect(upload.ok).toBe(false);
  });

  it("membuat dokumen, menulis berkas, dan menyimpan metadata", async () => {
    const upload = await validateUpload(pdfFile("uji.pdf", "CREATE"));
    expect(upload.ok).toBe(true);
    if (!upload.ok) return;

    const result = await createDocument({
      metadata: metadata(),
      file: upload.file,
      actorId: petugasId,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    documentId = result.data.id;
    created.documentIds.push(documentId);

    const detail = await getDocumentDetail(documentId);
    expect(detail?.title).toBe(`Dokumen Uji ${suffix}`);
    expect(detail?.note).toBe("catatan uji");

    if (detail) {
      created.storagePaths.push(detail.storagePath);
      const bytes = await readPrivateFile(detail.storagePath);
      expect(bytes.byteLength).toBe(detail.fileSize);
      expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    }
  });

  it("mengganti berkas dan menghapus berkas lama", async () => {
    const before = await getDocumentDetail(documentId);
    expect(before).not.toBeNull();
    const oldPath = before!.storagePath;

    const upload = await validateUpload(pdfFile("uji-baru.pdf", "REPLACE"));
    expect(upload.ok).toBe(true);
    if (!upload.ok) return;

    const result = await replaceDocumentFile({ id: documentId, file: upload.file });
    expect(result.ok).toBe(true);

    const after = await getDocumentDetail(documentId);
    expect(after?.originalFileName).toBe("uji-baru.pdf");
    expect(after?.storagePath).not.toBe(oldPath);
    if (after) created.storagePaths.push(after.storagePath);

    await expect(readPrivateFile(oldPath)).rejects.toBeTruthy();
  });

  it("memfilter dokumen berdasarkan kata kunci", async () => {
    const filter = DocumentFilterSchema.parse({ q: `Dokumen Uji ${suffix}` });
    const result = await listDocuments(filter);
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items.some((item) => item.id === documentId)).toBe(true);
  });

  it("mengubah metadata tanpa menyentuh berkas", async () => {
    const result = await updateDocumentMetadata({
      id: documentId,
      metadata: metadata({ title: `Dokumen Uji ${suffix} (revisi)` }),
    });
    expect(result.ok).toBe(true);
    const detail = await getDocumentDetail(documentId);
    expect(detail?.title).toBe(`Dokumen Uji ${suffix} (revisi)`);
  });

  it("mengarsipkan lalu memulihkan dokumen", async () => {
    const archived = await archiveDocument({ id: documentId, actorId: adminId });
    expect(archived.ok).toBe(true);
    const afterArchive = await getDocumentDetail(documentId);
    expect(afterArchive?.status).toBe("archived");

    const restoreAgain = await archiveDocument({ id: documentId, actorId: adminId });
    expect(restoreAgain.ok).toBe(false);

    const restored = await restoreDocument({ id: documentId });
    expect(restored.ok).toBe(true);
    const afterRestore = await getDocumentDetail(documentId);
    expect(afterRestore?.status).toBe("active");
  });

  it("menyusun ringkasan dashboard dari basis data", async () => {
    const summary = await getDashboardSummary();
    expect(summary.monthlyTrend).toHaveLength(6);
    expect(summary.totalActive).toBeGreaterThanOrEqual(1);
    expect(summary.activeCategories).toBeGreaterThanOrEqual(1);
  });
});

describe("integrasi service: pengguna", () => {
  let userId = "";

  it("membuat pengguna dan menolak username duplikat", async () => {
    const username = `ujiuser${suffix}`;
    const created1 = await createUser(
      {
        name: "Pengguna Uji",
        username,
        email: `${username}@contoh.id`,
        role: ROLES.VIEWER,
        password: "Rahasia123",
        isActive: true,
      },
      adminId,
    );
    expect(created1.ok).toBe(true);
    if (!created1.ok) return;
    userId = created1.data.id;
    created.userIds.push(userId);

    const duplicate = await createUser(
      {
        name: "Pengguna Uji Lain",
        username,
        email: `${username}-lain@contoh.id`,
        role: ROLES.VIEWER,
        password: "Rahasia123",
        isActive: true,
      },
      adminId,
    );
    expect(duplicate.ok).toBe(false);
  });

  it("melindungi administrator aktif terakhir", async () => {
    const demote = await updateUser(
      adminId,
      {
        name: "Administrator",
        username: process.env.SEED_ADMIN_USERNAME?.toLowerCase() ?? "admin",
        email: process.env.SEED_ADMIN_EMAIL?.toLowerCase() ?? "admin@contoh.local",
        role: ROLES.VIEWER,
        isActive: true,
      },
      userId,
    );
    expect(demote.ok).toBe(false);

    const deactivate = await setUserActive(adminId, false, userId);
    expect(deactivate.ok).toBe(false);
  });

  it("tidak mengizinkan pengguna menonaktifkan akun sendiri", async () => {
    const result = await setUserActive(userId, false, userId);
    expect(result.ok).toBe(false);
  });

  it("mengubah peran dan menonaktifkan pengguna lain", async () => {
    const updated = await updateUser(
      userId,
      {
        name: "Pengguna Uji",
        username: `ujiuser${suffix}`,
        email: `ujiuser${suffix}@contoh.id`,
        role: ROLES.ARCHIVIST,
        isActive: true,
      },
      adminId,
    );
    expect(updated.ok).toBe(true);

    const deactivated = await setUserActive(userId, false, adminId);
    expect(deactivated.ok).toBe(true);
  });

  it("mereset kata sandi sehingga hash berubah", async () => {
    const before = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    const result = await resetUserPassword(userId, "SandiBaru123", adminId);
    expect(result.ok).toBe(true);

    const after = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    expect(after?.passwordHash).not.toBe(before?.passwordHash);
    expect(await verifyPassword(after!.passwordHash, "SandiBaru123")).toBe(true);
  });
});

describe("integrasi service: laporan & log", () => {
  it("menghasilkan rekap laporan", async () => {
    const report = await getReport(ReportFilterSchema.parse({}));
    expect(report.total).toBeGreaterThanOrEqual(1);
    expect(report.rows.length).toBeGreaterThanOrEqual(1);
    expect(report.rows.length).toBeLessThanOrEqual(report.maxRows);
    expect(Array.isArray(report.byCategory)).toBe(true);
  });

  it("membaca log aktivitas beserta filternya", async () => {
    const result = await listActivityLogs(ActivityLogFilterSchema.parse({}));
    expect(result.page).toBe(1);
    expect(result.perPage).toBe(20);
  });
});
