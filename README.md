# ArsipDigital-PUPR

**Sistem Informasi Pengarsipan Dokumen Dinas Pekerjaan Umum dan Penataan Ruang (PUPR) Provinsi Riau.**

Arsip dokumen dikelola secara digital dengan kontrol akses berbasis peran (RBAC)
yang diperiksa di sisi server — bukan sekadar menyembunyikan tombol di antarmuka.

> Status pengembangan: **Tahap 1–6 selesai**. Fitur inti (kategori, dokumen,
> pengguna, laporan, log aktivitas, dashboard) berfungsi dan telah diuji,
> termasuk ekspor **XLSX**, status memuat (*skeleton*), dan data awal yang kaya.
> Data awal bersifat **sintetis** untuk keperluan pengembangan/demonstrasi.

---

## Teknologi

| Lapisan      | Pilihan                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| Framework    | Next.js 16 (App Router) + React 19, TypeScript strict                     |
| Styling      | Tailwind CSS v4 + shadcn/ui (Base UI) + tema "navy + emas"                |
| Database     | SQLite + Prisma ORM 7 (driver adapter `better-sqlite3`) untuk pengembangan |
| Penyimpanan  | Berkas privat di `storage/private/` (di luar `public/`), nama acak UUID    |
| Autentikasi  | `iron-session` (cookie terenkripsi HMAC) + Argon2id (`@node-rs/argon2`)   |
| Validasi     | Zod v4                                                                    |
| Pengujian    | Vitest (unit + integrasi layanan)                                         |
| Lint/type    | ESLint (eslint-config-next) + `tsc --noEmit`                              |

Keputusan teknis dan asumsi MVP didokumentasikan di [docs/decisions.md](docs/decisions.md).
Prosedur pencadangan/pemulihan ada di [docs/backup-restore.md](docs/backup-restore.md).

## Menjalankan

Prasyarat: Node.js 20 atau lebih baru, npm.

```bash
# 1. Pasang dependensi
npm install

# 2. Siapkan lingkungan
copy .env.example .env   # lalu sesuaikan isinya (kunci sesi, kredensial seed)

# 3. Siapkan database (SQLite) + generate Prisma Client
npm run db:migrate       # membuat/menerapkan migrasi
npm run db:seed          # data awal + berkas PDF contoh (data sintetis, idempoten)

# Opsional: pastikan berkas contoh benar-benar ada
npm run verify:seed

# 4. Jalankan pengembangan
npm run dev              # buka http://localhost:3000
```

### Akun awal (lingkungan pengembangan)

Kredensial diambil dari `.env` (lihat `SEED_*`). Login pertama:

- **Administrator** — `admin` / nilai `SEED_ADMIN_PASSWORD`
- **Petugas Arsip** — `petugas` dan `petugas2` / nilai `SEED_STAFF_PASSWORD`
- **Pimpinan / Viewer** — `pimpinan` / nilai `SEED_VIEWER_PASSWORD`

Daftar akun tidak lagi ditampilkan di halaman login (lihat catatan penyimpangan
PRD §13 di [docs/decisions.md](docs/decisions.md)); kredensial hanya ada di `.env`.

## Peran & izin

| Kemampuan                              | Administrator | Petugas Arsip | Pimpinan/Viewer |
| -------------------------------------- | :-----------: | :-----------: | :-------------: |
| Dashboard                              |       ✓       |       ✓       |        ✓        |
| Lihat & unduh/pratinjau dokumen        |       ✓       |       ✓       |        ✓        |
| Lihat laporan                          |       ✓       |       ✓       |        ✓        |
| Tambah/ubah/ganti berkas/arsip dokumen |       ✓       |       ✓       |        –        |
| Kelola kategori                        |       ✓       |       –       |        –        |
| Kelola pengguna                        |       ✓       |       –       |        –        |
| Lihat log aktivitas                    |       ✓       |       –       |        –        |

Matriks izin ada di `lib/roles.ts`; pemeriksaan sebenarnya dilakukan di server
(`requirePermission`, pemeriksaan di setiap Server Action dan route handler).

## Fitur utama

- **Kategori** — tambah/ubah, aktif/nonaktif (tidak dihapus permanen), hitung dokumen.
- **Dokumen** — tambah dengan unggah berkas, daftar + pencarian/filter/urut/pagination,
  detail, pratinjau aman, unduh, ubah metadata, ganti berkas, arsipkan/pulihkan.
- **Pengguna** (Administrator) — tambah/ubah, aktif/nonaktif, reset kata sandi.
  Dilindungi agar tidak menghabiskan administrator aktif terakhir.
- **Laporan** — rekap per kategori/unit/status/tahun + ekspor **CSV** dan
  **XLSX** (aman dari formula injection). Batas baris laporan 5.000 dengan
  penanda `truncated`.
- **Log aktivitas** — mencatat masuk/keluar, perubahan data, unduhan, ekspor, dll.
- **Profil** — ubah nama/email dan ubah kata sandi sendiri.
- **Dashboard** — seluruh angka berasal dari query database (tanpa nilai hardcoded).

## Skrip

| Perintah              | Fungsi                                               |
| --------------------- | ---------------------------------------------------- |
| `npm run dev`         | Server pengembangan (Turbopack)                      |
| `npm run build`       | Build produksi                                       |
| `npm run start`       | Jalankan build produksi                              |
| `npm run lint`        | ESLint                                               |
| `npm run typecheck`   | TypeScript type check (`tsc --noEmit`)               |
| `npm test`            | Unit + integrasi test (Vitest)                       |
| `npm run db:generate` | Bangkitkan Prisma Client                             |
| `npm run db:migrate`  | Prisma `migrate dev` (membuat/menerapkan migrasi)    |
| `npm run db:deploy`   | Prisma `migrate deploy` (produksi/CI)                |
| `npm run db:seed`     | Isi data awal + berkas contoh (idempoten)            |
| `npm run db:reset`    | Hapus database & terapkan migrasi dari awal          |
| `npm run db:studio`   | Antarmuka visual Prisma Studio                       |
| `npm run verify:seed` | Periksa integritas data & berkas contoh              |

## Struktur

```
app/                    Rute & UI (App Router)
  (app)/                Halaman ber-otentikasi (dashboard, dokumen, dll.)
  api/                  Route handler (unduh, pratinjau, ekspor CSV/XLSX)
  login/                Halaman masuk + form (Server Action)
  error.tsx             Penanganan error 500
  not-found.tsx         Halaman 404
  forbidden/            Halaman 403
components/             Komponen UI (shadcn + shell + pagination/status/empty)
features/               Modul bisnis & Server Actions
  auth/  documents/  categories/  users/  profile/
lib/                    Utilitas inti
  generated/prisma/     Prisma Client (ter-generate, jangan diedit)
  storage.ts            Penyimpanan privat + validasi berkas (magic bytes)
  roles.ts              Peran & matriks izin
  dal.ts                Data Access Layer + guard halaman
  session.ts            Sesi (iron-session)
  password.ts           Argon2id
  validation/           Skema Zod
  export.ts             Pembuat CSV aman
  xlsx.ts               Pembuat XLSX tanpa dependensi (ZIP + XML)
server/                 Layanan server (document/user/category/report/activity/auth)
prisma/                 Skema, migrasi, seed
scripts/                make-session-cookie.ts, verify-seed.ts
tests/                  Unit + integrasi test (Vitest)
proxy.ts                Pemeriksaan rute optimistis (dulu: middleware)
docs/                   decisions.md, backup-restore.md
storage/private/        Berkas arsip privat (di-gitignore)
```

## Keamanan

- Kata sandi di-hash Argon2id; tidak pernah disimpan/taatkan sebagai teks polos.
- Sesi disimpan dalam cookie terenkripsi (`httpOnly`, `sameSite=lax`, 8 jam,
  `secure` saat produksi). Sesi menyimpan penanda singkat hash kata sandi:
  bila kata sandi diubah/direset, sesi lama otomatis tidak berlaku.
- Otorisasi diperiksa di **server** untuk setiap halaman dan aksi:
  - `requireUser()` / `requirePermission()` pada halaman (redirect ke `/login` / `/forbidden`).
  - Validasi + cek izin pada setiap Server Action dan route handler `/api/*`.
- Rate limit login (memori, 5 percobaan / 15 menit) — lihat keterbatasan di `docs/decisions.md`.
- Berkas arsip disimpan di `storage/private/` (di luar `public/`) dengan nama acak
  dan hanya dapat diakses lewat endpoint berizin (`/api/dokumen/[id]/unduh`,
  `/api/dokumen/[id]/pratinjau`). Jenis berkas divalidasi dari *magic bytes*,
  bukan `Content-Type` dari peramban.
- Ekspor CSV dilindungi dari formula injection; tidak memuat path internal,
  hash, atau data autentikasi.
- Log aktivitas otomatis tanpa menyimpan kata sandi/token.

## Catatan penting

- Struktur skema Prisma portabel SQLite → PostgreSQL; saat berpindah provider buat
  migrasi baru terhadap database kosong, lalu jalankan `npm run db:deploy`.
- Data awal (seed) bersifat **sintetis** (bukan arsip resmi instansi); berkas PDF
  contoh dibuat otomatis oleh seed sehingga pratinjau/unduh dapat diuji.
- Ekspor **XLSX** tersedia selain **CSV**. Berkas XLSX dibuat tanpa dependensi
  eksternal (`lib/xlsx.ts`: arsip ZIP berisi part XML, deflate via `node:zlib`).
- Penanda `DEMO`/`Contoh` **tidak ditampilkan** pada antarmuka. Ini keputusan
  yang disetujui dan menyimpang dari PRD §13 — dicatat di `docs/decisions.md`.
- Jangan commit `.env` — rahasia produksi tidak boleh ada di repositori.
- Hentikan `npm run dev` sebelum menjalankan `npm run build` (keduanya menulis
  ke folder `.next`; menjalankannya bersamaan dapat merusak tipe rute yang
  di-generate). Jika sudah terjadi, hapus folder `.next` lalu build ulang.
