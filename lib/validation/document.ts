import { z } from "zod";
import { dateInput } from "@/lib/validation/common";

export const DocumentMetadataSchema = z.object({
  documentNumber: z.string().trim().max(80, { error: "Nomor dokumen maksimal 80 karakter." }).optional().default(""),
  title: z.string().trim().min(1, { error: "Judul dokumen wajib diisi." }).max(200, { error: "Judul dokumen maksimal 200 karakter." }),
  categoryId: z.string().trim().min(1, { error: "Kategori wajib dipilih." }),
  documentType: z.string().trim().max(60, { error: "Jenis dokumen maksimal 60 karakter." }).optional().default(""),
  documentDate: dateInput("Tanggal dokumen"),
  receivedDate: dateInput("Tanggal diterima"),
  sender: z.string().trim().max(160, { error: "Pengirim maksimal 160 karakter." }).optional().default(""),
  recipient: z.string().trim().max(160, { error: "Penerima maksimal 160 karakter." }).optional().default(""),
  description: z.string().trim().max(2000, { error: "Deskripsi maksimal 2000 karakter." }).optional().default(""),
  tags: z.string().trim().max(300, { error: "Kata kunci maksimal 300 karakter." }).optional().default(""),
  note: z.string().trim().max(500, { error: "Catatan maksimal 500 karakter." }).optional().default(""),
  accessLevel: z.enum(["public", "division"], { error: "Tingkat akses tidak valid." }),
  submitForReview: z.string().optional().default(""),
});

export type DocumentMetadataInput = z.infer<typeof DocumentMetadataSchema>;

export const DocumentFilterSchema = z.object({
  q: z.string().trim().optional().default(""),
  categoryId: z.string().trim().optional().default(""),
  divisionId: z.string().trim().optional().default(""),
  status: z.enum(["active", "archived", "all"]).optional().default("active"),
  reviewStatus: z.enum(["all", "none", "draft", "in_review", "changes_requested", "approved", "rejected"]).optional().default("all"),
  scope: z.enum(["all", "mine", "division"]).optional().default("all"),
  year: z.string().trim().optional().default("").refine((value) => value === "" || /^\d{4}$/.test(value), { error: "Tahun tidak valid." }),
  dateFrom: dateInput("Tanggal awal"),
  dateTo: dateInput("Tanggal akhir"),
  sort: z.enum(["createdAt", "documentDate", "title", "documentNumber", "updatedAt"]).optional().default("createdAt"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  perPage: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export type DocumentFilterInput = z.infer<typeof DocumentFilterSchema>;

export const ArchiveSchema = z.object({
  reason: z.string().trim().max(300, { error: "Alasan maksimal 300 karakter." }).optional().default(""),
});

export const ReviewActionSchema = z.object({
  comment: z.string().trim().max(1000, { error: "Catatan maksimal 1000 karakter." }).optional().default(""),
});
