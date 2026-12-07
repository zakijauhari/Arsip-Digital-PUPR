/**
 * Setup unit/integration test.
 * - Memuat variabel lingkungan dari `.env` agar service dapat mengakses DB.
 * - Nilai cadangan dipakai bila `.env` belum lengkap (mis. CI).
 */
import "dotenv/config";

process.env.DATABASE_URL ??= "file:./dev.db";
process.env.SESSION_SECRET ??= "test-secret-minimal-32-karakter-1234567890";
// NODE_ENV sudah diatur menjadi "test" oleh Vitest, jadi tidak ditimpa di sini.
