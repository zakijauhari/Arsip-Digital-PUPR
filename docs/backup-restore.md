# Pencadangan & Pemulihan Data (ArsipDigital-PUPR)

Dokumen ini menjelaskan cara mencadangkan dan memulihkan **basis data** dan
**berkas arsip privat** aplikasi ArsipDigital-PUPR. Gunakan sebagai acuan operasional;
sesuaikan dengan kebijakan TI instansi.

> Prinsip: basis data dan berkas harus dicadangkan **bersamaan**. Metadata tanpa
> berkas (atau sebaliknya) menghasilkan arsip yang tidak dapat diunduh.

## 1. Apa yang perlu dicadangkan

| Komponen          | Lokasi default                     | Keterangan                                    |
| ----------------- | ---------------------------------- | --------------------------------------------- |
| Basis data        | `prisma/dev.db` (SQLite, dari `.env`) | Metadata pengguna, kategori, dokumen, log   |
| Berkas arsip      | `storage/private/`                 | Berkas fisik (nama acak). Diatur `STORAGE_ROOT` |
| Konfigurasi       | `.env`                             | Rahasia — simpan di tempat terenkripsi         |

Kedua folder `*.db*` dan `/storage/` sudah di-ignore oleh git, jadi tidak ikut
di-commit. Cadangan harus disimpan di luar repositori.

## 2. Pencadangan (SQLite — pengembangan)

1. Hentikan aplikasi agar tidak ada penulisan saat menyalin.
2. Salin basis data dan berkas:

```powershell
# Ganti path cadangan sesuai kebutuhan
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$dest  = "D:\cadangan\arsipdigital-$stamp"
New-Item -ItemType Directory -Path $dest -Force | Out-Null

Copy-Item 'prisma\dev.db'        "$dest\dev.db"
Copy-Item 'storage\private'      "$dest\storage" -Recurse

# Rahasia: simpan terpisah & terenkripsi
Copy-Item '.env'                 "$dest\env.backup"
```

3. Jalankan aplikasi kembali.

> Untuk basis data yang sedang aktif, `prisma/dev.db` dapat disalin dengan aman
> bila tidak ada penulisan. Jika ragu, gunakan SQLite `.backup`:
> `sqlite3 prisma/dev.db ".backup '$dest\dev.db'"`.

## 3. Pemulihan (SQLite)

1. Hentikan aplikasi.
2. Ganti berkas dan folder dengan salinan cadangan:

```powershell
Copy-Item "$dest\dev.db"     'prisma\dev.db' -Force
Remove-Item 'storage\private' -Recurse -Force
Copy-Item "$dest\storage"    'storage\private' -Recurse
Copy-Item "$dest\env.backup" '.env' -Force
```

3. Terapkan migrasi (bila versi skema berbeda) lalu periksa integritas:

```bash
npm run db:deploy        # aman bila tidak ada migrasi baru
npm run verify:seed      # pastikan berkas contoh/metadata konsisten
```

4. Jalankan aplikasi dan uji alur utama (login, buka dokumen, unduh).

## 4. Produksi (PostgreSQL)

Saat deployment memakai PostgreSQL:

- Gunakan `pg_dump`/`pg_restore` untuk basis data, bukan penyalinan berkas:

```bash
pg_dump  --format=custom --file=arsipdigital-$STAMP.dump "$DATABASE_URL"
pg_restore --clean --if-exists --dbname="$DATABASE_URL" arsipdigital-$STAMP.dump
```

- `STORAGE_ROOT` arahkan ke penyimpanan persisten (volume/disk) dan cadangkan
  direktori tersebut secara terpisah dengan kebijakan retensi.
- Jalankan `npm run db:deploy` untuk menerapkan migrasi yang belum dijalankan.

## 5. Jadwal & retensi (saran)

- **Harian**: basis data (dump) + sinkronisasi berkas baru.
- **Mingguan**: salinan penuh `STORAGE_ROOT`.
- **Retensi**: simpan beberapa titik pemulihan sesuai kebijakan instansi.
- **Uji pulih**: lakukan uji pemulihan berkala ke lingkungan terpisah — cadangan
  yang tidak pernah diuji belum tentu dapat dipulihkan.

## 6. Keterbatasan yang diketahui

- Berkas privat disimpan pada filesystem lokal secara default; untuk
  multi-instance/HA, pindahkan `STORAGE_ROOT` ke penyimpanan bersama
  (mis. volume bersama atau object storage) dan sesuaikan `lib/storage.ts`.
- Rate limit login disimpan di memori proses (lihat `docs/decisions.md`), tidak
  perlu dicadangkan.
