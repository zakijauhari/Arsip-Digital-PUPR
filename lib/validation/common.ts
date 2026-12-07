import { z } from "zod";

/** Utilitas validasi bersama. */

/** True bila string berbentuk tanggal ISO `YYYY-MM-DD` yang valid. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
  );
}

/** Skema tanggal opsional dari `<input type="date">` ("" = kosong). */
export function dateInput(label: string) {
  return z
    .string()
    .trim()
    .max(10, { error: `${label} tidak valid.` })
    .optional()
    .default("")
    .refine((value) => value === "" || isIsoDate(value), {
      error: `${label} tidak valid.`,
    });
}

/** Mengonversi nilai tanggal ISO menjadi `Date | null`. */
export function parseDateInput(value: string): Date | null {
  if (!value) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

/** Mengonversi tanggal database menjadi nilai `<input type="date">`. */
export function toDateInput(value: Date | null | undefined): string {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}

/** Bentuk state standar yang dikembalikan Server Action ke form. */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
};

export const emptyFormState: FormState = {};

/** True bila semua nilai pada record kosong. */
export function isBlank(value: unknown): boolean {
  return value === null || value === undefined || String(value).trim() === "";
}
