import { z } from "zod";
import { dateInput } from "@/lib/validation/common";

/** Validasi metadata dokumen (prd.md §5.4). Berkas divalidasi terpisah. */
export const DocumentMetadataSchema = z.object({
  documentNumber: z
    .string()
    .trim()
    .max(80, { error: "Nomor dokumen maksimal 80 karakter." })
    .optional()
    .default(""),
  title: z
    .string()
    .trim()
    .min(1, { error: "Judul dokumen wajib diisi." })
    .max(200, { error: "Judul dokumen maksimal 200 karakter." }),
  categoryId: z
    .string()
    .trim()
    .min(1, { error: "Kategori wajib dipilih." }),
  documentType: z
    .string()
    .trim()
    .max(60, { error: "Jenis dokumen maksimal 60 karakter." })
    .optional()
    .default(""),
  documentDate: dateInput("Tanggal dokumen"),
  receivedDate: dateInput("Tanggal diterima"),
  unitName: z
    .string()
    .trim()
    .max(120, { error: "Unit/bidang maksimal 120 karakter." })
    .optional()
    .default(""),
  sender: z
    .string()
    .trim()
    .max(160, { error: "Pengirim maksimal 160 karakter." })
    .optional()
    .default(""),
  recipient: z
    .string()
    .trim()
    .max(160, { error: "Penerima maksimal 160 karakter." })
    .optional()
    .default(""),
  description: z
    .string()
    .trim()
    .max(2000, { error: "Deskripsi maksimal 2000 karakter." })
    .optional()
    .default(""),
  tags: z
    .string()
    .trim()
    .max(300, { error: "Kata kunci maksimal 300 karakter." })
    .optional()
    .default(""),
  note: z
    .string()
    .trim()
    .max(500, { error: "Catatan maksimal 500 karakter." })
    .optional()
    .default(""),
  accessLevel: z.enum(["internal", "restricted"], {
    error: "Tingkat akses tidak valid.",
  }),
});

export type DocumentMetadataInput = z.infer<typeof DocumentMetadataSchema>;

/** Filter daftar dokumen (prd.md §5.3). Nilai dari query string. */
export const DocumentFilterSchema = z.object({
  q: z.string().trim().optional().default(""),
  categoryId: z.string().trim().optional().default(""),
  unitName: z.string().trim().optional().default(""),
  status: z.enum(["active", "archived", "all"]).optional().default("active"),
  year: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((value) => value === "" || /^\d{4}$/.test(value), {
      error: "Tahun tidak valid.",
    }),
  dateFrom: dateInput("Tanggal awal"),
  dateTo: dateInput("Tanggal akhir"),
  sort: z
    .enum(["createdAt", "documentDate", "title", "documentNumber", "updatedAt"])
    .optional()
    .default("createdAt"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  perPage: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export type DocumentFilterInput = z.infer<typeof DocumentFilterSchema>;

/** Alasan opsional saat mengarsipkan dokumen (prd.md §4.5). */
export const ArchiveSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(300, { error: "Alasan maksimal 300 karakter." })
    .optional()
    .default(""),
});
