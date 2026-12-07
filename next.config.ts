import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Aplikasi ini sepenuhnya bergantung pada data dinamis (database + sesi),
  // sehingga Cache Components (PPR) tidak diaktifkan. Lihat docs/decisions.md.
  // Modul native (SQLite driver & argon2) harus dieksternal agar tidak
  // dibundel ke dalam server bundle.
  serverExternalPackages: [
    "better-sqlite3",
    "@prisma/adapter-better-sqlite3",
    "@node-rs/argon2",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
