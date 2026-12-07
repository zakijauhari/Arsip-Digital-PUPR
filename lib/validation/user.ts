import { z } from "zod";
import { ROLE_VALUES } from "@/lib/roles";

const roleSchema = z.enum(ROLE_VALUES as [string, ...string[]], {
  error: "Peran tidak valid.",
});

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, { error: "Username minimal 3 karakter." })
  .max(60, { error: "Username maksimal 60 karakter." })
  .regex(/^[a-z0-9._-]+$/, {
    error:
      "Username hanya boleh berisi huruf kecil, angka, titik, garis bawah, dan tanda hubung.",
  });

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, { error: "Email wajib diisi." })
  .max(160, { error: "Email maksimal 160 karakter." })
  .refine((value) => z.email().safeParse(value).success, {
    error: "Format email tidak valid.",
  });

const nameSchema = z
  .string()
  .trim()
  .min(2, { error: "Nama minimal 2 karakter." })
  .max(120, { error: "Nama maksimal 120 karakter." });

/** Password minimal 8 karakter, memuat huruf dan angka. */
export const passwordSchema = z
  .string()
  .min(8, { error: "Kata sandi minimal 8 karakter." })
  .max(72, { error: "Kata sandi maksimal 72 karakter." })
  .regex(/[a-zA-Z]/, { error: "Kata sandi harus memuat huruf." })
  .regex(/[0-9]/, { error: "Kata sandi harus memuat angka." });

/** Pembuatan pengguna oleh administrator (prd.md §5.7). */
export const CreateUserSchema = z.object({
  name: nameSchema,
  username: usernameSchema,
  email: emailSchema,
  role: roleSchema,
  password: passwordSchema,
  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional()
    .default(true),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;

/** Perubahan data pengguna (tanpa kata sandi). */
export const UpdateUserSchema = z.object({
  name: nameSchema,
  username: usernameSchema,
  email: emailSchema,
  role: roleSchema,
  isActive: z
    .union([z.literal("true"), z.literal("false")])
    .transform((value) => value === "true"),
});

export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;

/** Reset kata sandi oleh administrator. */
export const ResetPasswordSchema = z.object({
  password: passwordSchema,
});

/** Filter daftar pengguna. */
export const UserFilterSchema = z.object({
  q: z.string().trim().optional().default(""),
  role: z.string().trim().optional().default("all"),
  status: z.enum(["active", "inactive", "all"]).optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  perPage: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export type UserFilterInput = z.infer<typeof UserFilterSchema>;

/** Perubahan profil sendiri (prd.md §5.10). */
export const ProfileSchema = z.object({
  name: nameSchema,
  email: emailSchema,
});

export type ProfileInput = z.infer<typeof ProfileSchema>;
