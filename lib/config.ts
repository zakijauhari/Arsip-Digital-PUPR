export const ACCESS_LEVEL_OPTIONS = [
  { value: "public", label: "Publik (semua divisi)", hint: "Dapat dilihat seluruh pengguna yang masuk." },
  { value: "division", label: "Divisi (internal divisi)", hint: "Hanya terlihat oleh divisi pemilik dan pimpinan." },
] as const;

export type AccessLevelValue = (typeof ACCESS_LEVEL_OPTIONS)[number]["value"];

export const REVIEW_STATUS_OPTIONS = [
  { value: "none", label: "Tanpa review" },
  { value: "draft", label: "Draf" },
  { value: "in_review", label: "Menunggu review" },
  { value: "changes_requested", label: "Perlu revisi" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
] as const;

export const ALLOWED_EXTENSIONS = ["pdf","docx","xlsx","jpg","jpeg","png"] as const;
export type AllowedExtension = (typeof ALLOWED_EXTENSIONS)[number];
export const MIME_BY_EXTENSION: Record<AllowedExtension, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};
export const ALLOWED_MIME_TYPES: string[] = Array.from(new Set(Object.values(MIME_BY_EXTENSION)));
export const PREVIEWABLE_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"];
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "10 MB";
export const ALLOWED_UPLOAD_HINT = "Format diizinkan: PDF, DOCX, XLSX, JPG, JPEG, PNG. Ukuran maksimal 10 MB.";
export const PAGE_SIZES = [10, 25, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;
export const DOCUMENT_TYPE_SUGGESTIONS = ["Surat Masuk","Surat Keluar","Surat Keputusan","Laporan","Kontrak","Berita Acara","Dokumen Perencanaan","Dokumen Teknis"] as const;
