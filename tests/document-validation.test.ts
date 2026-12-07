import { describe, expect, it } from "vitest";
import { DocumentFilterSchema, DocumentMetadataSchema } from "@/lib/validation/document";
import { CategorySchema } from "@/lib/validation/category";
import { ReportFilterSchema } from "@/lib/validation/report";
import { ActivityLogFilterSchema } from "@/lib/validation/activity";
import { CreateUserSchema, UpdateUserSchema } from "@/lib/validation/user";

describe("lib/validation/document (DocumentMetadataSchema)", () => {
  it("menerima metadata minimal yang sah dan mengisi nilai bawaan", () => {
    const result = DocumentMetadataSchema.safeParse({
      title: "Surat Undangan",
      categoryId: "cat-1",
      accessLevel: "internal",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.documentNumber).toBe("");
      expect(result.data.tags).toBe("");
      expect(result.data.accessLevel).toBe("internal");
    }
  });

  it("menolak judul kosong dan kategori kosong", () => {
    const result = DocumentMetadataSchema.safeParse({
      title: "   ",
      categoryId: "",
      accessLevel: "internal",
    });
    expect(result.success).toBe(false);
  });

  it("menolak tingkat akses yang tidak dikenal", () => {
    const result = DocumentMetadataSchema.safeParse({
      title: "Dokumen",
      categoryId: "cat-1",
      accessLevel: "publik",
    });
    expect(result.success).toBe(false);
  });

  it("menolak tanggal yang tidak valid", () => {
    const result = DocumentMetadataSchema.safeParse({
      title: "Dokumen",
      categoryId: "cat-1",
      accessLevel: "internal",
      documentDate: "2026-02-30",
    });
    expect(result.success).toBe(false);
  });
});

describe("lib/validation/document (DocumentFilterSchema)", () => {
  it("menerapkan nilai bawaan untuk filter kosong", () => {
    const result = DocumentFilterSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("active");
      expect(result.data.perPage).toBe(10);
      expect(result.data.page).toBe(1);
      expect(result.data.sort).toBe("createdAt");
    }
  });

  it("membatasi perPage maksimal 100", () => {
    expect(DocumentFilterSchema.safeParse({ perPage: "500" }).success).toBe(false);
  });

  it("menolak tahun yang bukan empat digit", () => {
    expect(DocumentFilterSchema.safeParse({ year: "26" }).success).toBe(false);
  });
});

describe("lib/validation/category (CategorySchema)", () => {
  it("menolak nama kategori yang terlalu pendek", () => {
    expect(CategorySchema.safeParse({ name: "ab" }).success).toBe(false);
  });

  it("menerima nama kategori yang sah", () => {
    const result = CategorySchema.safeParse({ name: "Surat Masuk" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.description).toBe("");
  });
});

describe("lib/validation/report & activity", () => {
  it("ReportFilterSchema default status = all", () => {
    const result = ReportFilterSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.status).toBe("all");
  });

  it("ActivityLogFilterSchema default action = all dan perPage = 20", () => {
    const result = ActivityLogFilterSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.action).toBe("all");
      expect(result.data.perPage).toBe(20);
    }
  });
});

describe("lib/validation/user", () => {
  it("menormalkan username dan email menjadi huruf kecil", () => {
    const result = CreateUserSchema.safeParse({
      name: "Budi",
      username: "Budi.Santoso",
      email: "BUDI@Contoh.ID",
      role: "viewer",
      password: "Rahasia123",
      isActive: "true",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.username).toBe("budi.santoso");
      expect(result.data.email).toBe("budi@contoh.id");
      expect(result.data.isActive).toBe(true);
    }
  });

  it("menolak kata sandi tanpa angka", () => {
    const result = CreateUserSchema.safeParse({
      name: "Budi",
      username: "budi",
      email: "budi@contoh.id",
      role: "viewer",
      password: "hanyahuruf",
      isActive: "true",
    });
    expect(result.success).toBe(false);
  });

  it("menolak peran yang tidak dikenal", () => {
    const result = CreateUserSchema.safeParse({
      name: "Budi",
      username: "budi",
      email: "budi@contoh.id",
      role: "superadmin",
      password: "Rahasia123",
      isActive: "true",
    });
    expect(result.success).toBe(false);
  });

  it("UpdateUserSchema mengubah isActive menjadi boolean", () => {
    const result = UpdateUserSchema.safeParse({
      name: "Budi",
      username: "budi",
      email: "budi@contoh.id",
      role: "archivist",
      isActive: "false",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.isActive).toBe(false);
  });
});
