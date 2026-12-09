import { z } from "zod";
import { ROLE_VALUES } from "@/lib/roles";

const roleSchema = z.enum(ROLE_VALUES as [string, ...string[]], { error: "Peran tidak valid." });
const boolFromString = z.union([z.boolean(), z.string()]).transform((v) => v === true || v === "true" || v === "1" || v === "on");

export const CreateUserSchema = z.object({
  name: z.string().trim().min(1, { error: "Nama wajib diisi." }).max(120),
  username: z.string().trim().min(3).max(40).regex(/^[a-z0-9._-]+$/i, { error: "Username hanya huruf kecil, angka, titik, strip, garis bawah." }).transform((v) => v.toLowerCase()),
  email: z.string().trim().email({ error: "Email tidak valid." }).max(160).transform((v) => v.toLowerCase()),
  role: roleSchema,
  divisionId: z.string().trim().optional().default(""),
  password: z.string().min(8, { error: "Kata sandi minimal 8 karakter." }).max(128).regex(/[A-Za-z]/, { error: "Kata sandi harus memuat huruf." }).regex(/[0-9]/, { error: "Kata sandi harus memuat angka." }),
  isActive: boolFromString.optional().default(true),
});

export const UpdateUserSchema = z.object({
  name: z.string().trim().min(1, { error: "Nama wajib diisi." }).max(120),
  username: z.string().trim().min(3).max(40).regex(/^[a-z0-9._-]+$/i, { error: "Username hanya huruf kecil, angka, titik, strip, garis bawah." }).transform((v) => v.toLowerCase()),
  email: z.string().trim().email({ error: "Email tidak valid." }).max(160).transform((v) => v.toLowerCase()),
  role: roleSchema,
  divisionId: z.string().trim().optional().default(""),
  isActive: boolFromString.optional().default(true),
});

export const ResetPasswordSchema = z.object({ password: z.string().min(8, { error: "Kata sandi minimal 8 karakter." }).max(128).regex(/[A-Za-z]/, { error: "Kata sandi harus memuat huruf." }).regex(/[0-9]/, { error: "Kata sandi harus memuat angka." }) });

export const ProfileSchema = z.object({
  name: z.string().trim().min(1, { error: "Nama wajib diisi." }).max(120),
  email: z.string().trim().email({ error: "Email tidak valid." }).max(160).transform((v) => v.toLowerCase()),
});

export const UserFilterSchema = z.object({
  q: z.string().trim().optional().default(""),
  role: z.string().trim().optional().default("all"),
  status: z.enum(["all", "active", "inactive"]).optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  perPage: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type UserFilterInput = z.infer<typeof UserFilterSchema>;
