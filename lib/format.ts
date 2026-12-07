/**
 * Utilitas format tampilan (Bahasa Indonesia).
 * Format data/API tetap memakai ISO 8601; pemformatan hanya untuk tampilan.
 */

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function toDate(value: Date | string | number): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Contoh: 13 Oktober 2026 */
export function formatDateID(value: Date | string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "-";
  const date = toDate(value);
  if (!date) return "-";
  return `${date.getDate()} ${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;
}

/** Contoh: 13 Oktober 2026, 14.06 */
export function formatDateTimeID(value: Date | string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "-";
  const date = toDate(value);
  if (!date) return "-";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${formatDateID(date)}, ${hh}.${mm}`;
}

/** Contoh: 1,5 MB */
export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return "-";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  const rounded = size >= 10 ? Math.round(size) : Math.round(size * 10) / 10;
  return `${rounded.toString().replace(".", ",")} ${units[unitIndex]}`;
}
