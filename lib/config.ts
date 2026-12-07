/**
 * Konfigurasi unggah & tampilan data (satu sumber untuk server dan klien).
 * Sesuai prd.md §5.4 dan §7.2: format serta batas ukuran ditentukan di satu
 * tempat, bukan di-hardcode berulang-ulang.
 */

/** Batas ukuran berkas. Dapat diubah di sini (default 10 MB). */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "10 MB";

export const ALLOWED_EXTENSIONS = [
  "pdf",
  "docx",
  "xlsx",
  "jpg",
  "jpeg",
  "png",
] as const;

export type AllowedExtension = (typeof ALLOWED_EXTENSIONS)[number];

export const MIME_BY_EXTENSION: Record<AllowedExtension, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

export const ALLOWED_MIME_TYPES: string[] = Array.from(
  new Set(Object.values(MIME_BY_EXTENSION)),
);

/** Format yang dapat dipratinjau langsung di peramban (prd.md §5.5). */
export const PREVIEWABLE_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"];

export const ALLOWED_UPLOAD_HINT =
  "Format diizinkan: PDF, DOCX, XLSX, JPG, JPEG, PNG. Ukuran maksimal 10 MB.";

/** Pagination (prd.md §5.3). */
export const PAGE_SIZES = [10, 25, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

/** Saran jenis dokumen (prd.md §5.4 butir 4) — boleh diisi bebas. */
export const DOCUMENT_TYPE_SUGGESTIONS = [
  "Surat Masuk",
  "Surat Keluar",
  "Surat Keputusan",
  "Laporan",
  "Kontrak",
  "Berita Acara",
  "Dokumen Perencanaan",
  "Dokumen Teknis",
] as const;

/** Saran unit/bidang (prd.md §5.4 butir 7) — disimpan sebagai teks bebas. */
export const UNIT_SUGGESTIONS = [
  "Sekretariat",
  "Bidang Bina Marga",
  "Bidang Sumber Daya Air",
  "Bidang Cipta Karya",
  "Bidang Tata Ruang",
] as const;

export const ACCESS_LEVEL_OPTIONS = [
  {
    value: "internal",
    label: "Internal",
    hint: "Dapat diakses seluruh pengguna yang telah masuk.",
  },
  {
    value: "restricted",
    label: "Terbatas",
    hint: "Ditandai terbatas untuk keperluan internal aplikasi.",
  },
] as const;

export type AccessLevelValue = (typeof ACCESS_LEVEL_OPTIONS)[number]["value"];
