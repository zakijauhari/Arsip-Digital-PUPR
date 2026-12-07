/** Hasil operasi pada service layer (dipakai Server Action). */
export type ServiceResult<T = void> =
  | { ok: true; data: T }
  | {
      ok: false;
      message: string;
      fieldErrors?: Record<string, string>;
      /** Kode internal untuk pemetaan status HTTP bila diperlukan. */
      code?: "NOT_FOUND" | "CONFLICT" | "VALIDATION" | "FORBIDDEN";
    };

export function serviceOk<T>(data: T): ServiceResult<T> {
  return { ok: true, data };
}

export function serviceError(
  message: string,
  options?: {
    fieldErrors?: Record<string, string>;
    code?: "NOT_FOUND" | "CONFLICT" | "VALIDATION" | "FORBIDDEN";
  },
): ServiceResult<never> {
  return { ok: false, message, ...options };
}
