import { z } from "zod";

/** Skema login. Pesan error generik agar tidak membocorkan keberadaan akun. */
export const LoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, { error: "Username atau email wajib diisi." })
    .max(255, { error: "Username atau email terlalu panjang." }),
  password: z
    .string()
    .min(1, { error: "Kata sandi wajib diisi." })
    .max(255, { error: "Kata sandi terlalu panjang." }),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Kata sandi saat ini wajib diisi." }),
    newPassword: z
      .string()
      .min(8, { error: "Kata sandi baru minimal 8 karakter." })
      .max(72, { error: "Kata sandi baru maksimal 72 karakter." })
      .regex(/[a-zA-Z]/, { error: "Kata sandi baru harus memuat huruf." })
      .regex(/[0-9]/, { error: "Kata sandi baru harus memuat angka." }),
    confirmPassword: z.string().min(1, { error: "Konfirmasi kata sandi wajib diisi." }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    error: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;

/** Bentuk state yang dikembalikan Server Action ke form. */
export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
};
