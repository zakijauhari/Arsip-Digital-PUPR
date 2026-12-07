/**
 * Pembuat ekspor CSV (prd.md §5.8).
 *
 * - Melindungi dari formula injection: nilai teks yang diawali `=`, `+`, `-`,
 *   `@`, TAB, atau CR diberi awalan apostrof agar tidak dieksekusi sebagai
 *   rumus saat dibuka di aplikasi spreadsheet.
 * - Ekspor TIDAK memuat path internal penyimpanan, hash, token, atau data
 *   autentikasi.
 *
 * Catatan: ekspor XLSX tercantum pada prd.md §3.2 sebagai fitur tahap
 * lanjutan; MVP menyediakan CSV yang dapat dibuka di Excel.
 */

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function sanitizeCsvValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  const text = String(value);
  // Buang karakter kontrol yang tidak aman di spreadsheet.
  const cleaned = text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  return FORMULA_PREFIX.test(cleaned) ? `'${cleaned}` : cleaned;
}

export function escapeCsvField(value: string): string {
  if (/["\r\n,]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCsv(
  headers: string[],
  rows: (string | number)[][],
): string {
  const lines: string[] = [];
  lines.push(headers.map((h) => escapeCsvField(sanitizeCsvValue(h))).join(","));
  for (const row of rows) {
    lines.push(
      row.map((cell) => escapeCsvField(sanitizeCsvValue(cell))).join(","),
    );
  }
  // BOM agar Excel membaca UTF-8 dengan benar.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/** Nama berkas ekspor: `<jenis>-<YYYYMMDD>.<ext>` (prd.md §5.8). */
export function exportFileName(baseName: string, extension: string): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate(),
  ).padStart(2, "0")}`;
  const safeBase = baseName
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${safeBase}-${stamp}.${extension}`;
}

/** Header `Content-Disposition` yang aman (ASCII + fallback UTF-8). */
export function contentDisposition(fileName: string, inline = false): string {
  // Buang pemisah path, karakter kontrol, dan kutip agar header aman.
  const base = fileName.replace(/[\\/]+/g, "_");
  const ascii = base.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  const encoded = encodeURIComponent(base);
  const type = inline ? "inline" : "attachment";
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}
