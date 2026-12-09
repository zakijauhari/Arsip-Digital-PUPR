# ArsipDigital-PUPR

Sistem informasi pengarsipan dokumen internal Dinas Pekerjaan Umum dan Penataan Ruang (PUPR) Provinsi Riau.

Aplikasi ini mengelola arsip dokumen secara digital dengan kontrol akses berbasis peran (RBAC) yang diperiksa di sisi server (bukan sekadar menyembunyikan tombol di UI), pembatasan visibilitas per divisi, versioning dokumen, dan alur review pimpinan.

> Status: fitur inti berjalan (kategori, divisi, dokumen, versioning, review, pengguna, laporan, log aktivitas, dashboard). Data seed bersifat **sintetis** untuk pengembangan/demonstrasi.

## Teknologi

| Lapisan | Pilihan |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19, TypeScript strict |
| Styling | Tailwind CSS v4 + shadcn/ui (Base UI) + tema "navy + emas" |
| Database | SQLite + Prisma ORM 7 (adapter `better-sqlite3`) |
| Penyimpanan | Berkas privat di `storage/private/` (di luar `public/`), nama acak UUID |
| Autentikasi | `iron-session` (cookie terenkripsi HMAC) + Argon2id (`@node-rs/argon2`) |
| Validasi | Zod v4 |
| Pengujian | Vitest (unit + integrasi layanan) |
| Lint/type | ESLint (`eslint-config-next`) + `tsc --noEmit` |

Dokumen pendukung:
- [docs/decisions.md](docs/decisions.md) - keputusan teknis/asumsi
- [docs/backup-restore.md](docs/backup-restore.md) - prosedur backup/restore

## Menjalankan

Prasyarat: Node.js 20+ (disarankan Node 22) dan npm.

```bash
# 1. Pasang dependensi
npm install

# 2. Siapkan environment
copy .env.example .env
# lalu sesuaikan SESSION_SECRET dan kredensial seed

# 3. Siapkan database + Prisma Client + data awal
npm run db:migrate
npm run db:seed

# Opsional: verifikasi data/berkas seed
npm run verify:seed

# 4. Jalankan mode pengembangan
npm run dev
# buka http://localhost:3000
`

Catatan Windows/PowerShell: gunakan ; untuk merantai command, bukan &&.

## Akun awal (development/testing)

Seed saat ini mereset data testing dan membuat akun berikut (**password = username**):

- **Administrator** - `admin` / `admin`
- **Pimpinan (Viewer)** - `pimpinan` / `pimpinan`
- **Petugas Arsip** - `petugas1` / `petugas1` (Divisi: Bidang Bina Marga)
- **Petugas Arsip** - `petugas2` / `petugas2` (Divisi: Bidang Sumber Daya Air)
- **Petugas Arsip** - `petugas3` / `petugas3` (Divisi: Bidang Cipta Karya)

Seed juga membuat 5 divisi dan 4 dokumen dummy per petugas (total 12) untuk pengujian alur dokumen/review. Data ini bersifat sintetis dan aman dihapus/diganti.

## Peran & izin

| Kemampuan | Administrator | Petugas Arsip | Pimpinan/Viewer |
| --- | :---: | :---: | :---: |
| Dashboard | Ya | Ya | Ya |
| Lihat & unduh/pratinjau dokumen (sesuai visibilitas) | Ya | Ya | Ya |
| Tambah dokumen | Ya | Ya | Tidak |
| Ubah metadata / ganti berkas (dokumen divisi sendiri) | Ya | Ya | Tidak |
| Arsipkan / pulihkan dokumen (sesuai aturan) | Ya | Ya (divisi sendiri) | Tidak |
| Ajukan dokumen ke review | Ya | Ya (divisi sendiri) | Tidak |
| Komentar thread review | Ya | Ya (divisi sendiri/terlihat) | Ya |
| Keputusan review (setujui/revisi/tolak) | Tidak | Tidak | Ya |
| Kelola kategori | Ya | Tidak | Tidak |
| Kelola divisi | Ya | Tidak | Tidak |
| Kelola pengguna | Ya | Tidak | Tidak |
| Lihat log aktivitas | Ya | Tidak | Tidak |
| Lihat laporan / ekspor | Ya | Ya | Ya |

Sumber kebenaran izin: lib/roles.ts. Enforcement nyata ada di server (equireUser/equirePermission, Server Action, route handler API, dan query service).

## Fitur utama

### 1. Divisi (master data)
- Admin dapat menambah/mengubah divisi dan status aktif/nonaktif.
- Divisi dipakai sebagai kepemilikan dokumen dan afiliasi petugas.
- Akun petugas wajib memiliki divisi (divisionId); admin/pimpinan boleh tanpa divisi.
- Memindahkan petugas ke divisi lain tidak memindahkan dokumen lama (dokumen tetap menyimpan divisionId saat diunggah).

### 2. Dokumen
- Unggah dokumen dengan metadata: nomor, judul, kategori, tipe, tanggal dokumen/diterima, divisi, pengirim/penerima, deskripsi, tag, catatan, visibilitas.
- Format berkas: PDF, DOCX, XLSX, JPG, JPEG, PNG (maks 10 MB). Validasi tipe menggunakan magic bytes.
- Berkas disimpan privat (`storage/private/`) dengan nama acak; akses hanya lewat endpoint berizin.
- Daftar dokumen mendukung pencarian, filter, urut, dan pagination.
- Menu **Dokumen** menampilkan semua dokumen yang boleh dilihat user; menu **Dokumen Saya** menampilkan dokumen yang diunggah oleh user login.
- Filter kepemilikan: `Semua terlihat` / `Milik saya` / `Divisi saya`.
- Detail dokumen menampilkan metadata, status, riwayat versi, thread review, dan label "Milik Anda" bila dokumen diunggah oleh user login.
- Aksi: pratinjau/unduh, ubah metadata, ganti berkas, arsipkan/pulihkan.

### 3. Visibilitas & kepemilikan dokumen
- `accessLevel = public` ("Publik (semua divisi)"): terlihat oleh pengguna yang login sesuai peran.
- `accessLevel = division` ("Divisi"): terlihat oleh admin/pimpinan dan petugas divisi pemilik (serta pengunggahnya).
- Admin/pimpinan dapat melihat semua dokumen; petugas dibatasi oleh visibilitas/divisi.
- **Kepemilikan tampilan**: "Dokumen Saya" hanya memuat dokumen dengan `uploadedById` milik user login.
- **Pengelolaan tetap kolaboratif per divisi**: petugas dalam divisi yang sama tetap dapat mengelola dokumen milik divisi tersebut (edit/ganti berkas/arsip/ajukan review) sesuai izin, meskipun dokumen dibuat petugas lain.
- Dokumen publik/divisi lain yang bukan milik user bisa terlihat di menu Dokumen (sesuai akses), tetapi tidak masuk Dokumen Saya.

### 4. Versioning dokumen
- Versi 1 dibuat saat dokumen diunggah.
- Setiap perubahan metadata atau ganti berkas membuat snapshot DocumentVersion baru (metadata + referensi berkas).
- Berkas lama tetap disimpan (tidak ditimpa), sehingga riwayat versi bisa ditelusuri.
- Aksi review/arsip tidak membuat versi baru.
- Halaman detail menampilkan riwayat versi.

### 5. Workflow review pimpinan
Status review (eviewStatus) terpisah dari status arsip (status):

- 
one / draft : belum masuk antrian review / draf.
- in_review : diajukan ke pimpinan, terkunci dari edit.
- changes_requested : pimpinan meminta revisi (komentar wajib).
- pproved : disetujui pimpinan.
- ejected : ditolak pimpinan (komentar wajib).

Aturan penting:
- Petugas/admin (sesuai izin kelola) dapat mengajukan dokumen ke review.
- Hanya pimpinan yang dapat memberi keputusan review (pproved, changes_requested, ejected).
- Dokumen in_review tidak bisa diedit/diganti berkas.
- Setelah pproved/ejected, edit berikutnya mengembalikan status ke draft dan perlu diajukan review lagi (versi baru).
- Arsip boleh dilakukan saat 
one/draft/approved/rejected (bukan saat in_review).
- Thread review/komentar tersimpan per dokumen (ReviewComment).

### 6. Kategori
- CRUD kategori oleh admin.
- Kategori bisa dinonaktifkan (tidak dihapus permanen) dan menampilkan hitungan dokumen.

### 7. Pengguna
- Admin dapat tambah/ubah pengguna, atur peran, divisi, status aktif, dan reset kata sandi.
- Proteksi server-side mencegah admin aktif terakhir dihapus/dinonaktifkan/didemote.
- Profil sendiri: ubah nama/email dan ganti kata sandi.

### 8. Laporan & ekspor
- Rekap berdasarkan kategori/divisi/status/tahun (sesuai data dan akses).
- Ekspor CSV dan XLSX.
- Ekspor CSV aman dari formula injection.
- Batas baris laporan 5.000 dengan penanda 	runcated.

### 9. Log aktivitas & dashboard
- Log aktivitas mencatat aksi penting: login/logout, CRUD data, unduh/pratinjau, submit/keputusan review, ekspor, dll.
- Dashboard menampilkan statistik dari query database (bukan nilai hardcoded), termasuk statistik review/divisi.
- Dashboard menampilkan ringkasan "Dokumen Saya" dan daftar dokumen terbaru milik user.

## Struktur schema (ringkas)

Model utama Prisma (prisma/schema.prisma):

- User: akun, role (dmin|archivist|viewer), divisionId, status aktif.
- Division: master divisi.
- Category: master kategori dokumen.
- Document: metadata + status arsip (ctive|archived) + status review (eviewStatus) + visibilitas (ccessLevel) + file aktif.
- DocumentVersion: snapshot versi dokumen (metadata + file + catatan perubahan + pembuat).
- ReviewComment: thread komentar/aksi review per dokumen.
- ActivityLog: jejak aktivitas.

Relasi penting:
- User.divisionId -> Division.id (opsional, wajib untuk petugas secara validasi bisnis).
- Document.divisionId -> Division.id (divisi pemilik dokumen).
- DocumentVersion.documentId -> Document.id.
- ReviewComment.documentId -> Document.id.

## Struktur folder

`	ext
app/                    Route & UI (App Router)
  (app)/                Halaman terautentikasi
    dashboard/
    dokumen/
    review/
    kategori/
    divisi/
    laporan/
    pengguna/
    log-aktivitas/
    profil/
  api/                  Route handler (unduh/pratinjau/ekspor)
  login/
  error.tsx
  not-found.tsx
  forbidden/
components/             Komponen UI (shadcn, shell, badge, form, table)
features/               Server Actions per modul (auth/documents/categories/divisions/users/profile)
server/                 Service/query bisnis (akses data + aturan domain)
lib/                    Utilitas (roles, dal, session, storage, validation, export/xlsx, prisma)
prisma/                 schema, migrations, seed
scripts/                utilitas (verify/reset/seed helper)
tests/                  Vitest unit + integrasi
storage/private/        Berkas arsip privat (di-gitignore)
docs/                   keputusan teknis & backup/restore
`

## Skrip

| Perintah | Fungsi |
| --- | --- |
| 
pm run dev | Server pengembangan |
| 
pm run build | Build produksi |
| 
pm run start | Jalankan build produksi |
| 
pm run lint | ESLint |
| 
pm run typecheck | TypeScript type check |
| 
pm test | Unit + integrasi test (Vitest) |
| 
pm run db:generate | Generate Prisma Client |
| 
pm run db:migrate | Prisma migrate dev |
| 
pm run db:deploy | Prisma migrate deploy |
| 
pm run db:seed | Isi data awal + berkas contoh (idempoten) |
| 
pm run db:clear-archive | Bersihkan arsip (sesuai script) |
| 
pm run db:reset | Reset DB dan terapkan migrasi dari awal |
| 
pm run db:studio | Prisma Studio |
| 
pm run verify:seed | Verifikasi integritas seed/berkas |

## Keamanan

- Password di-hash dengan Argon2id; tidak disimpan/ditampilkan sebagai plaintext.
- Session cookie terenkripsi (httpOnly, sameSite=lax, secure di production), menyimpan marker hash password sehingga session lama invalid setelah password berubah.
- Otorisasi dicek di server pada halaman, Server Action, dan route handler /api/*.
- Login memiliki rate limit (in-memory).
- Berkas arsip berada di luar public/ dan hanya diakses lewat endpoint berizin.
- Tipe file divalidasi dari magic bytes, bukan hanya ekstensi/Content-Type browser.
- CSV export dilindungi dari formula injection.
- Log aktivitas tidak menyimpan password/token.

## Catatan penting

- Jalankan 
pm run typecheck dan 
pm run test setelah perubahan. Jalankan 
pm run build saat memvalidasi rilis/route produksi.
- Hentikan 
pm run dev sebelum 
pm run build (keduanya menulis ke .next). Jika build/dev bentrok, hapus .next lalu jalankan ulang.
- Skema Prisma saat ini memakai SQLite; saat pindah ke PostgreSQL buat migrasi baru terhadap DB kosong lalu jalankan 
pm run db:deploy.
- Data seed adalah data sintetis, bukan arsip resmi instansi.
