import type { ServiceResult } from "@/lib/service-result";
import type { FormState } from "@/lib/validation/auth";

/**
 * Konversi hasil service (Record<string,string>) menjadi bentuk error form
 * (Record<string,string[]>) yang dipakai `useActionState`.
 */
export function toFormErrors(
  fieldErrors?: Record<string, string>,
): Record<string, string[]> | undefined {
  if (!fieldErrors) return undefined;
  const entries = Object.entries(fieldErrors);
  if (entries.length === 0) return undefined;
  return Object.fromEntries(entries.map(([key, value]) => [key, [value]]));
}

/** Mengubah hasil service menjadi state form standar. */
export function serviceResultToFormState(
  result: Extract<ServiceResult<unknown>, { ok: false }>,
): FormState {
  return {
    message: result.message,
    errors: toFormErrors(result.fieldErrors),
  };
}
