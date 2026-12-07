import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      // Modul server-only tidak bisa diimpor di luar React Server Component;
      // ganti dengan stub kosong agar service/utilitas server tetap dapat diuji.
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    // SQLite dev hanya mendukung satu penulis; jalankan berkas test berurutan.
    fileParallelism: false,
  },
});
