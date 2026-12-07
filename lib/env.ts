import "server-only";
import { z } from "zod";

/**
 * Validasi variabel lingkungan yang dipakai di server.
 * Gagal cepat (fail fast) dengan pesan jelas bila konfigurasi belum lengkap.
 */
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, { error: "DATABASE_URL wajib diisi." }),
  SESSION_SECRET: z
    .string()
    .min(32, { error: "SESSION_SECRET wajib minimal 32 karakter." }),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = envSchema.safeParse({
  DATABASE_URL: process.env.DATABASE_URL,
  SESSION_SECRET: process.env.SESSION_SECRET,
  NODE_ENV: process.env.NODE_ENV,
});

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(
    `Konfigurasi lingkungan tidak valid. Salin .env.example menjadi .env dan lengkapi:\n${details}`,
  );
}

export const env = parsed.data;
