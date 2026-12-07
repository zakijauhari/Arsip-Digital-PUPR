# Keputusan Teknis & Asumsi (ArsipDigital-PUPR)

Dokumen ini mencatat keputusan desain dan asumsi MVP agar setiap tahap berikutnya
konsisten dan dapat dipertanggungjawabkan. Basis acuan: `prd.md`.

## Ruang lingkup saat ini

**Tahap 1–6 selesai dan terverifikasi**: fondasi proyek, data & keamanan, modul
inti dokumen, dashboard & administrasi, penyempurnaan, dan verifikasi akhir
(lint, typecheck, unit + integrasi test, build produksi, uji HTTP dengan sesi
asli, dan alur setiap peran).

Yang belum dibangun (di luar MVP, disebut eksplisit di UI/dokumen ini):

- **Model hierarki unit** sebagai master data — unit masih berupa teks bebas.
- **Pengaturan aplikasi** (permission `settings.manage` sudah ada, belum ada UI).
- Penegakan tingkat akses berkas selain penanda (`internal`/`restricted`).

## Stack & alat (PRD §9.2)

| Area          | Pilihan                                                                 |
| ------------- | ----------------------------------------------------------------------- |
| Framework     | Next.js 16 (App Router), React 19, TypeScript strict, ESLint            |
| Styling       | Tailwind CSS v4 + shadcn/ui (Base UI), tema "navy + emas" (lihat catatan) |
| Database      | SQLite (dev) via Prisma ORM 7 + driver adapter `better-sqlite3`          |
| Deployment DB | PostgreSQL (provider `postgresql`) — migrasi baru dari DB kosong         |
| Penyimpanan   | Filesystem privat (`storage/private/`), nama acak UUID                   |
| Autentikasi   | `iron-session` (cookie terenkripsi) + Argon2id (`@node-rs/argon2`)       |
| Validasi      | Zod v4                                                                   |
| Pengujian     | Vitest (unit + integrasi), `tsc --noEmit`, ESLint, `next build`          |

Catatan penting:

- Prisma 7 menggunakan **driver adapter** dan generator `prisma-client` dengan
  output eksplisit ke `lib/generated/prisma` (di-gitignore; dibangkitkan ulang
  via `npm run db:generate`).
- Konfigurasi Prisma berada di `prisma7.config.ts`, memuat `DATABASE_URL` dari
  lingkungan dan perintah seed.
- Migrasi Prisma bersifat provider-spesifik: perpindahan SQLite → PostgreSQL
  memerlukan migrasi baru terhadap database kosong.

### Catatan tema visual (penyelarasan dengan logo)

PRD §8.1 menyarankan struktur/navigasi **navy atau biru tua**, latar
putih/abu-abu muda, dan aksen **hijau/teal** seperlunya. Tema diselaraskan
dengan **logo resmi PUPR** (`logo/logo-pupr.png`) yang tersusun dari navy
`#01037C` dan emas `#FFCD00`. Karena itu **aksen hijau/teal PRD digantikan
emas** demi kohesi identitas; struktur tetap mengikuti PRD:

- Rail sidebar **navy** `#01037C` (identik dengan latar kotak logo → tepi logo
  menyatu dan emblem emasnya seolah mengambang), latar konten netral
  hampir-putih, dan tombol/aksi utama bernuansa navy.
- Gaya editorial-minimal: garis rambut (hairline), label mikro mono
  (Geist Mono), dan aksen warna navy pada satu kata kunci di judul.
- **Emas hanya dipakai di atas permukaan navy/gelap** atau sebagai isian dengan
  teks navy — bukan sebagai teks di latar terang.
- **Token mode gelap** turut didefinisikan (peran dibalik seperti logo: tombol
  primer emas dengan teks navy). Namun aplikasi saat ini berjalan dalam mode
  terang karena belum ada pengalih tema; token gelap bersifat siap-pakai.

Kontras teks diverifikasi memenuhi WCAG AA: putih di atas navy **16.09:1**,
navy di atas emas **10.71:1**, teks muted di atas kartu **6.27:1**. Emas di
atas putih hanya **1.5:1** sehingga dilarang untuk teks/garis; untuk aksen
keluarga emas pada latar terang dipakai *ochre* `#8F6B00` (4.92:1, mis. batang
diagram). Ring fokus memakai navy di latar terang dan emas di rail gelap agar
selalu terlihat. Penyimpangan ini murni visual — tidak mengubah fungsi,
otorisasi, penyimpanan, ataupun skema data.

### Catatan penyimpangan yang disetujui

Keputusan berikut dibuat atas permintaan pemilik proyek dan **menyimpang dari
PRD**. Dicatat agar transparan dan tidak dianggap kelalaian:

- **PRD §13 (data demo harus ditandai).** Aplikasi ini hanya dijalankan di
  localhost untuk keperluan pemaparan laporan, sehingga penanda `DEMO`/`Contoh`
  dan kartu kredensial di halaman login **tidak ditampilkan**. Konsekuensinya:
  antarmuka tampak seperti sistem sungguhan. Mitigasi: seluruh data tetap
  **sintetis** (nama, nomor, dan isi berkas dibuat-buat), dan tidak ada klaim
  integrasi/sertifikasi resmi. Kredensial tetap disimpan di `.env`, bukan di UI.
- **Data awal diperkaya** menjadi 24 dokumen (beragam kategori, unit, jenis,
  tingkat akses, status aktif/arsip, rentang Nov 2025–Okt 2026), 4 akun
  (1 admin, 2 petugas, 1 viewer), dan 18 entri log aktivitas. `createdAt`
  dokumen diisi eksplisit agar grafik tren dashboard terisi wajar.

## Keputusan & asumsi MVP

1. **Unit/bidang disimpan sebagai teks** (`unit_name`), bukan tabel terpisah.
   Tabel `units` ditangguhkan hingga unit kerja benar-benar dimodelkan.
2. **`document_number` tidak unik secara global** — hanya diindeks. Nomor arsip
   bisa saja sama di unit berbeda; keunikan penuh tidak dijamin MVP.
3. **Batas & jenis berkas**: maksimal **10 MB**; format **PDF, DOCX, XLSX, JPG,
   JPEG, PNG**. Nilai ini terpusat di `lib/config.ts`.
4. **Registrasi publik nonaktif.** Akun dibuat oleh Administrator melalui UI
   manajemen pengguna (atau seeder untuk data awal).
5. **Izin peran (default MVP)**: Petugas Arsip diizinkan membuat, mengubah,
   mengganti berkas, dan mengarsipkan dokumen (PRD: "jika diizinkan" —
   diinterpretasikan diizinkan untuk MVP). Manajemen kategori, akun pengguna, log
   aktivitas, dan pengaturan hanya untuk Administrator. Viewer hanya
   membaca/mengunduh dan melihat laporan.
6. **Role/status disimpan sebagai String** (admin/archivist/viewer,
   active/archived) dan divalidasi dengan Zod — membuat skema portabel antar
   provider tanpa enum native.
7. **`access_level` bersifat penanda, belum penegakan.** Dokumen bertanda
   `restricted` saat ini tetap dapat diakses seluruh pengguna yang telah masuk;
   penegakan per-berkas tidak termasuk MVP dan dicatat sebagai keterbatasan.
8. **Pengarsipan bersifat logis** (`status = archived` + `archived_at/by`); tidak
   ada penghapusan fisik dokumen, sehingga integritas arsip terjaga.
9. **Ekspor = CSV dan XLSX** (PRD §3.2 menaruh XLSX sebagai tahap lanjutan;
   kini tersedia). CSV diamankan dari formula injection (`lib/export.ts`);
   XLSX ditulis sebagai *inline string* sehingga teks seperti `=SUM(A1)` tetap
   teks biasa (`lib/xlsx.ts`). Keduanya tidak memuat path/hash internal.
10. **Batas baris laporan 5.000** (`REPORT_MAX_ROWS`) dengan penanda `truncated`
    (PRD §11.1). Untuk dataset jauh lebih besar, ganti dengan paginasi/agregasi SQL.

## Keputusan keamanan

- **Otorisasi di sisi server** untuk setiap halaman dan aksi:
  `requireUser()`/`requirePermission()` di halaman, validasi + cek izin di
  Server Action dan route handler `/api/*`. `proxy.ts` (dulu "middleware") hanya
  melakukan pemeriksaan **optimistis** dan tidak dianggap sebagai pagar utama.
- **Sesi**: cookie terenkripsi `iron-session` (`httpOnly`, `sameSite=lax`,
  masa berlaku 8 jam, `secure` saat produksi). Pengguna tetap dicek ulang ke
  database di setiap permintaan (akun yang dinonaktifkan langsung terblokir).
- **Pembatalan sesi saat kata sandi berubah**: sesi menyimpan penanda singkat
  (16 karakter) dari hash kata sandi. Bila hash berubah (ubah sendiri atau reset
  oleh admin), sesi lama otomatis ditolak di Data Access Layer. Setelah pengguna
  mengubah kata sandinya sendiri, sesi baru dibuat agar tetap masuk.
- **Kata sandi**: Argon2id dengan parameter aman; tidak ada teks polos; pesan
  error login generik (tidak membocorkan keberadaan akun).
- **Kontinuitas administrator**: sistem menolak menonaktifkan/menurunkan peran
  administrator **aktif terakhir**, serta menolak menonaktifkan atau mengubah
  peran akun sendiri dari UI pengguna.
- **Validasi berkas** memakai *magic bytes* (`lib/storage.ts`), bukan
  `Content-Type` dari peramban; nama asli dinormalisasi; nama fisik berupa UUID.
- **Rate limit login** (5 percobaan / 15 menit, kunci = identifier + IP) dalam
  memori. **Keterbatasan**: hanya berlaku per-instance; untuk deployment
  multi-instance harus diganti penyimpanan bersama (mis. Redis) atau rate
  limiter di proxy terbalik.
- **Log aktivitas** mencatat ringkasan (tindakan, pengguna, deskripsi singkat,
  IP) tanpa kata sandi/token/isi berkas. Kegagalan pencatatan tidak menggagalkan
  alur utama.
- **Berkas arsip** disimpan di `storage/private/` (di luar `public/`, di-gitignore)
  dan hanya diakses lewat endpoint berizin. Root dapat dipindah via env
  `STORAGE_ROOT` (mis. ke volume bersama/object storage pada tahap lanjutan).

## Keputusan UX & implementasi

- **Filter memakai `<form method="get">` biasa** sehingga tetap berfungsi tanpa
  JavaScript; pagination mempertahankan query string yang ada.
- **Semua angka dashboard dari query database** (tidak ada nilai hardcoded).
  "Ditambahkan bulan ini" dihitung dari `createdAt`.
- **Pencarian teks** memakai `contains` (SQLite `LIKE`, tidak peka huruf besar
  kecil untuk ASCII). SQLite tidak mendukung `mode: "insensitive"` Prisma.
- **Daftar tahun & rekap per tahun** dihitung di JS dari `select` ringan
  (tanggal saja) — memadai untuk MVP; dicatat sebagai keterbatasan.
- **Filter tanggal** memakai `documentDate` bila ada, jika tidak jatuh ke
  `createdAt`, agar dokumen tanpa tanggal tetap dapat difilter.
- **Unit & jenis dokumen** berupa teks bebas dengan saran (datalist), mengikuti
  keputusan "unit sebagai teks".
- **Interaksi destruktif** (nonaktifkan, arsipkan, ganti berkas, reset sandi)
  memakai tombol konfirmasi dan diproses melalui Server Action terpisah.
- **Status memuat (*skeleton*)** disediakan lewat `loading.tsx` di setiap halaman
  daftar/dashboard (PRD §3.1 poin 13, §8.4). Rangka murni tata letak
  (`components/page-skeleton.tsx`) — tidak menampilkan data palsu, dan
  menyertakan teks `role="status"` untuk pembaca layar.

## Keputusan Next.js 16

- `middleware.ts` diganti `proxy.ts` sesuai konvensi Next 16; file ini hanya
  mencegah tampilan halaman tanpa sesi agar bersih dan mengarahkan login.
- Route handler berada di `/api/*` dan **dikecualikan dari matcher proxy**;
  setiap handler memeriksa sesi sendiri (mengembalikan 401/403, bukan redirect).
- **`cacheComponents` (PPR) dimatikan** karena seluruh halaman bergantung data
  dinamis (database + sesi).
- Server Actions dipakai untuk mutasi dengan `useActionState` di sisi klien.
- **Jangan menjalankan `npm run build` saat `npm run dev` sedang aktif.** Pada
  Next 16, kedua proses menulis ke `.next` (dev menulis
  `.next/dev/types/routes.d.ts`) sehingga tipe rute dapat tertulis separuh dan
  membuat `tsc` gagal (`Expression expected` di `routes.d.ts`). Hentikan dev
  server dulu, atau hapus folder `.next` lalu ulangi. Ini murni efek samping
  alat, bukan kesalahan kode aplikasi.

## Pengujian

- **Unit test** untuk utilitas murni (roles, format, validasi, rate-limit,
  argon2, slug, session marker, storage/magic bytes, CSV, pembuat XLSX).
- **Integrasi test** menjalankan lapisan `server/*` terhadap database SQLite
  pengembangan: membuat/mengubah/mengarsipkan dokumen (termasuk berkas nyata di
  disk), guard kategori nonaktif, guard administrator terakhir, reset sandi, dan
  rekap laporan. Data uji dibersihkan pada `afterAll`.
  - Tes memakai stub `server-only` (lihat `vitest.config.mts`) dan berjalan
    berurutan (`fileParallelism: false`) karena SQLite hanya nyaman untuk satu
    penulis.
- **Verifikasi HTTP** dengan cookie `iron-session` asli: redirect login,
  RBAC (admin 200 / petugas & pimpinan → `/forbidden` pada rute terlarang),
  route handler `/api/*` mengembalikan 401 tanpa sesi, unduh/pratinjau PDF, dan
  ekspor CSV **dan XLSX** 200. Berkas XLSX dibuka ulang sebagai arsip ZIP untuk
  memastikan 5 lembar (Ringkasan, Per Kategori, Per Unit, Per Tahun, Daftar
  Dokumen) beserta isinya benar-benar ada.

## Konvensi respons API

Route handler `/api/*` mengembalikan:

- Sukses: isi berkas (unduh/pratinjau), CSV (`text/csv`), atau XLSX
  (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`).
- Gagal: teks/JSON ringkas dengan status HTTP yang tepat
  (`401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `400 BAD_REQUEST`).

## Verifikasi yang dijalankan

- `npm run lint` — bersih (0 error).
- `npm run typecheck` — lolos.
- `npm test` — seluruh unit + integrasi test lolos.
- `npm run build` — build produksi sukses; semua rute terdaftar.
- `npm run verify:seed` — metadata & berkas contoh konsisten.
- Verifikasi runtime via HTTP + sesi asli (lihat bagian Pengujian).

Setiap laporan tahapan di bawah `prd.md §17.1` harus jujur: fitur yang belum
diuji tidak boleh diklaim selesai.
