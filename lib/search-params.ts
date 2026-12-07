/** Nilai `searchParams` dari Next.js App Router. */
export type SearchParams = Record<string, string | string[] | undefined>;

/** Mengambil nilai pertama dari parameter yang bisa berbentuk array. */
export function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}
