# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Sistem Informasi Pengarsipan Dokumen Berbasis Web
### Dinas Pekerjaan Umum dan Penataan Ruang Provinsi Riau

**Versi:** 1.0  
**Status:** Draft kebutuhan awal untuk pengembangan  
**Bahasa aplikasi:** Bahasa Indonesia  
**Nama aplikasi sementara:** SIARD-PUPR (Sistem Informasi Arsip Dokumen PUPR)  
**Target utama:** Aplikasi internal berbasis web untuk pencatatan, penyimpanan, pencarian, pengelolaan, dan pemantauan dokumen dinas.

> **Catatan validasi:** PRD ini disusun berdasarkan judul proyek. Sesuaikan istilah, alur persetujuan, klasifikasi keamanan, retensi, dan prosedur pengarsipan dengan proposal, arahan pembimbing, serta SOP resmi instansi. Jangan mengklaim integrasi dengan sistem pemerintah lain, tanda tangan elektronik, atau kepatuhan sertifikasi tertentu jika belum benar-benar dibuat dan diverifikasi.

---

# 1. Ringkasan Produk

## 1.1 Latar belakang
Pengelolaan dokumen dinas membutuhkan pencatatan metadata yang konsisten, penyimpanan berkas yang terstruktur, serta mekanisme pencarian yang efisien. Penyimpanan yang tersebar di komputer atau folder yang berbeda dapat menyulitkan pelacakan dokumen, meningkatkan risiko duplikasi, dan membuat pemantauan aktivitas pengarsipan kurang terpusat.

Sistem ini dirancang sebagai aplikasi web internal untuk membantu petugas mengarsipkan dokumen secara terstruktur. Setiap dokumen memiliki metadata, kategori, nomor dokumen bila tersedia, tanggal, unit/bidang terkait, keterangan, serta berkas digital. Pengguna yang berwenang dapat mencari, melihat detail, mengunduh, memperbarui metadata, dan memantau aktivitas sesuai hak akses.

## 1.2 Tujuan produk
1. Memusatkan pencatatan metadata dan penyimpanan dokumen digital dalam satu aplikasi.
2. Mempermudah pencarian dokumen berdasarkan kata kunci dan filter.
3. Mengurangi kesalahan pencatatan melalui validasi formulir.
4. Menyediakan pembagian akses berdasarkan peran pengguna.
5. Menyimpan jejak aktivitas penting untuk membantu audit internal.
6. Menyediakan ringkasan statistik dan laporan pengarsipan.
7. Membuat antarmuka yang mudah dipahami, responsif, dan berbahasa Indonesia.

## 1.3 Tujuan yang bukan bagian dari MVP
Fitur berikut tidak termasuk cakupan awal kecuali diminta secara eksplisit:
- Integrasi otomatis dengan aplikasi persuratan, e-office, atau sistem pemerintah lain.
- Tanda tangan elektronik dan validasi sertifikat digital.
- OCR untuk mengekstrak teks dari hasil pindai.
- Klasifikasi dokumen otomatis menggunakan AI.
- Alur disposisi surat resmi, persetujuan berjenjang, dan notifikasi eksternal.
- Penyimpanan cloud pihak ketiga yang memerlukan layanan berbayar.
- Portal publik untuk menampilkan dokumen internal.
- Penghapusan otomatis berdasarkan jadwal retensi arsip.

## 1.4 Prinsip produk
- **Aman secara default:** dokumen dan halaman pengelolaan hanya dapat diakses pengguna yang telah masuk dan memiliki izin.
- **Metadata terstruktur:** dokumen tidak hanya berupa file; setiap file terhubung dengan data yang dapat dicari.
- **Jejak aktivitas:** aktivitas penting dicatat tanpa menyimpan kata sandi atau isi dokumen sensitif di log.
- **Mudah digunakan:** istilah UI konsisten dan instruksi formulir jelas.
- **Tidak mengada-ada:** statistik hanya berdasarkan data yang benar-benar ada di database.
- **Mudah dipelihara:** struktur kode modular, validasi terpusat, dan konfigurasi rahasia melalui environment variables.

# 2. Pengguna dan Hak Akses

## 2.1 Peran pengguna

### A. Administrator
Bertanggung jawab terhadap pengaturan aplikasi dan akun.
- Melihat dashboard dan seluruh dokumen yang berada dalam kewenangannya.
- Membuat, mengubah, menonaktifkan, dan mengatur peran akun pengguna.
- Mengelola kategori dokumen dan unit/bidang jika modul tersebut diaktifkan.
- Melihat log aktivitas.
- Melihat, mengubah metadata, dan mengelola dokumen sesuai kebijakan aplikasi.
- Mengakses laporan.
- Tidak dapat melihat kata sandi pengguna dalam bentuk asli.

### B. Petugas Arsip
Bertanggung jawab terhadap kegiatan pengarsipan sehari-hari.
- Melihat dashboard pengarsipan.
- Menambahkan dokumen dan mengunggah berkas.
- Melihat daftar dan detail dokumen yang boleh diakses.
- Mengubah metadata dokumen sesuai izin.
- Mengganti berkas dokumen jika diberi izin; tindakan ini harus tercatat.
- Mengunduh atau melihat pratinjau berkas sesuai izin.
- Membuat dan mengekspor laporan sesuai kewenangan.
- Tidak dapat mengelola akun administrator atau konfigurasi sistem.

### C. Pimpinan / Viewer
Pengguna yang memerlukan akses pemantauan dan pencarian.
- Melihat dashboard ringkasan.
- Melihat dan mencari dokumen yang diizinkan.
- Melihat detail metadata.
- Mengunduh dokumen hanya jika kebijakan akses mengizinkan.
- Melihat laporan.
- Tidak dapat menambah, mengubah, atau menghapus dokumen dan akun.

> Implementasikan otorisasi di sisi server untuk setiap route/API, bukan hanya menyembunyikan tombol di frontend. Nama peran dapat diubah mengikuti struktur organisasi yang disepakati.

## 2.2 Matriks hak akses

| Fitur | Administrator | Petugas Arsip | Pimpinan/Viewer |
|---|---|---|---|
| Dashboard | Ya | Ya | Ya, ringkasan |
| Lihat daftar/detail dokumen | Ya | Ya | Ya, sesuai izin |
| Tambah dokumen | Ya | Ya | Tidak |
| Edit metadata | Ya | Ya, sesuai izin | Tidak |
| Ganti berkas | Ya | Jika diizinkan | Tidak |
| Hapus/arsipkan secara logis | Ya, terbatas dan tercatat | Jika diizinkan | Tidak |
| Kelola kategori | Ya | Tidak, kecuali diberi izin | Tidak |
| Kelola akun dan peran | Ya | Tidak | Tidak |
| Lihat log aktivitas | Ya | Tidak atau terbatas | Tidak |
| Laporan | Ya | Ya | Ya, baca saja |
| Pengaturan sistem | Ya | Tidak | Tidak |

## 2.3 Aturan akun
- Login menggunakan username atau email dan kata sandi.
- Pendaftaran akun publik dinonaktifkan secara default.
- Administrator membuat akun atau mengaktifkan proses pendaftaran internal bila diperlukan.
- Akun memiliki status aktif/nonaktif.
- Akun nonaktif tidak dapat masuk.
- Kata sandi disimpan dengan algoritma hashing yang aman melalui library autentikasi tepercaya.
- Sediakan tombol keluar (logout) dan kedaluwarsa sesi.
- Sediakan mekanisme pembatasan percobaan login dan pesan kesalahan generik agar tidak membocorkan apakah username terdaftar.
- Jangan menanam kredensial administrator permanen di source code. Jika seed akun awal diperlukan, gunakan environment variables atau perintah setup yang aman dan wajib mengganti kata sandi awal.

# 3. Ruang Lingkup Fitur

## 3.1 MVP — wajib tersedia
1. Autentikasi login dan logout.
2. Kontrol akses berbasis peran.
3. Dashboard ringkasan.
4. CRUD metadata dokumen dengan validasi.
5. Unggah berkas dokumen digital.
6. Daftar, detail, pencarian, filter, pengurutan, dan pagination dokumen.
7. Unduh berkas yang diotorisasi.
8. Kategori dokumen.
9. Pengelolaan pengguna oleh administrator.
10. Log aktivitas penting.
11. Laporan dan ekspor data daftar dokumen.
12. Tampilan responsif desktop, tablet, dan ponsel.
13. Empty state, loading state, error state, konfirmasi tindakan, dan notifikasi sukses/gagal.
14. Data contoh untuk demo yang jelas ditandai sebagai data dummy.
15. Dokumentasi instalasi dan konfigurasi.

## 3.2 Fitur tahap lanjutan
- Riwayat versi berkas yang dapat dipulihkan.
- OCR dan pencarian isi dokumen PDF hasil pindai.
- Penandaan dokumen rahasia dengan kebijakan akses lebih rinci.
- Notifikasi dokumen baru atau dokumen yang memerlukan tindak lanjut.
- Kode QR untuk identifikasi arsip.
- Alur persetujuan/validasi metadata.
- Retensi arsip dan pengingat jadwal pemindahan/pemusnahan berdasarkan kebijakan resmi.
- Ekspor laporan PDF dan XLSX.
- Dashboard analitik berdasarkan bidang, kategori, tahun, dan jenis dokumen.
- Integrasi sistem eksternal setelah tersedia spesifikasi dan izin resmi.

# 4. Alur Kerja Utama

## 4.1 Login
1. Pengguna membuka halaman login.
2. Pengguna memasukkan username/email dan kata sandi.
3. Sistem memvalidasi kredensial di server.
4. Jika benar dan akun aktif, sistem membuat sesi yang aman lalu mengarahkan pengguna ke dashboard.
5. Jika gagal, sistem menampilkan pesan umum tanpa mengungkap detail sensitif.
6. Sistem mencatat percobaan atau hasil login sesuai kebijakan log.

## 4.2 Menambahkan dokumen
1. Petugas memilih menu **Dokumen** lalu **Tambah Dokumen**.
2. Petugas mengisi metadata wajib.
3. Petugas memilih kategori dan, bila digunakan, unit/bidang.
4. Petugas mengunggah file yang diizinkan.
5. Frontend memeriksa input awal dan backend mengulangi validasi.
6. Backend memeriksa ekstensi, MIME type, ukuran, nama file, serta potensi file berbahaya.
7. File disimpan menggunakan nama internal acak; nama asli disimpan sebagai metadata.
8. Data dokumen disimpan dalam transaksi yang konsisten.
9. Sistem menampilkan notifikasi berhasil dan membuka detail atau daftar dokumen.
10. Sistem mencatat aktivitas pembuatan dokumen.
11. Jika penyimpanan file atau database gagal, sistem membersihkan file sementara dan menampilkan pesan yang aman.

## 4.3 Mencari dokumen
1. Pengguna membuka daftar dokumen.
2. Pengguna memasukkan kata kunci atau memilih filter.
3. Sistem mencari pada metadata yang diizinkan, misalnya judul, nomor dokumen, deskripsi, kategori, dan unit/bidang.
4. Pengguna dapat mengurutkan dan berpindah halaman.
5. Pengguna membuka detail dokumen atau mengunduh berkas jika memiliki izin.
6. Filter aktif dapat dihapus melalui tombol **Reset Filter**.

## 4.4 Memperbarui dokumen
1. Pengguna yang berwenang membuka detail dokumen dan memilih **Edit**.
2. Sistem menampilkan metadata saat ini.
3. Pengguna memperbarui data dan menyimpan.
4. Backend memvalidasi perubahan dan memeriksa izin.
5. Perubahan disimpan dan dicatat di log aktivitas.
6. Jika berkas diganti, catat pergantian tersebut. Jangan menghapus file lama tanpa kebijakan yang jelas; untuk MVP, paling tidak simpan informasi nama/ukuran berkas lama di log, dan dokumentasikan jika versi lama tidak disimpan.

## 4.5 Pengarsipan atau penghapusan
- Gunakan **soft delete** atau status arsip/nonaktif untuk menghindari kehilangan data yang tidak disengaja.
- Tindakan harus memerlukan konfirmasi dan izin yang sesuai.
- Catat pelaku, waktu, dokumen terkait, dan alasan bila diperlukan.
- Dokumen yang diarsipkan tidak muncul pada daftar aktif secara default, tetapi dapat ditemukan melalui filter status oleh pengguna berwenang.
- Penghapusan permanen tidak disediakan pada MVP kecuali ada keputusan kebijakan yang eksplisit.

# 5. Spesifikasi Halaman dan Modul

## 5.1 Halaman Login
**Tujuan:** akses aman bagi pengguna internal.

Elemen:
- Identitas aplikasi dan nama instansi.
- Input username/email.
- Input kata sandi dengan tombol tampil/sembunyikan.
- Tombol **Masuk**.
- Indikator proses saat login.
- Pesan validasi yang jelas.
- Informasi bantuan admin bila pengguna tidak dapat masuk; jangan menampilkan informasi sensitif.

Kriteria:
- Layout rapi, tidak menampilkan dashboard sebelum autentikasi.
- Enter dapat mengirim form.
- Tombol tidak dapat diklik berulang selama request berjalan.
- Tidak menampilkan stack trace atau pesan database kepada pengguna.

## 5.2 Dashboard
**Tujuan:** memberi ringkasan keadaan pengarsipan.

Komponen:
- Sapaan dan nama pengguna.
- Kartu statistik:
  - Total dokumen aktif.
  - Dokumen ditambahkan bulan ini.
  - Jumlah kategori aktif.
  - Jumlah pengguna aktif (khusus administrator).
- Grafik tren dokumen per bulan jika data memadai.
- Grafik distribusi berdasarkan kategori jika data tersedia.
- Daftar dokumen terbaru.
- Aktivitas terbaru yang sesuai hak akses.
- Tombol cepat **Tambah Dokumen** untuk peran yang berhak.

Aturan:
- Angka diambil dari database, bukan angka statis.
- Filter waktu dan zona waktu konsisten.
- Jika belum ada data, tampilkan empty state yang informatif; jangan membuat grafik palsu.
- Batasi informasi aktivitas yang terlihat bagi peran Viewer.

## 5.3 Daftar Dokumen
Kolom tabel desktop:
- Nomor urut.
- Nomor dokumen.
- Judul dokumen.
- Kategori.
- Unit/bidang (jika modul digunakan).
- Tanggal dokumen.
- Tanggal unggah.
- Pengunggah.
- Status.
- Aksi.

Fitur:
- Pencarian teks.
- Filter kategori.
- Filter unit/bidang jika digunakan.
- Filter tahun atau rentang tanggal.
- Filter status aktif/diarsipkan sesuai izin.
- Pengurutan kolom yang relevan.
- Pagination dengan jumlah baris per halaman.
- Reset filter.
- Ekspor hasil sesuai filter dan izin.
- Empty state dan tombol tambah jika pengguna berhak.
- Pada layar kecil, tampilkan tampilan kartu atau tabel yang dapat digulir dengan tetap mudah digunakan.

Aksi per baris:
- **Detail**.
- **Unduh** jika diizinkan.
- **Edit** jika diizinkan.
- **Arsipkan** jika diizinkan.

## 5.4 Form Tambah/Edit Dokumen
Field yang disarankan:
1. **Nomor dokumen** — teks; opsional jika dokumen memang tidak memiliki nomor.
2. **Judul dokumen** — wajib.
3. **Kategori** — wajib.
4. **Jenis dokumen** — opsional atau wajib sesuai kebijakan; contoh: surat masuk, surat keluar, laporan, kontrak, gambar teknis, berita acara, dokumen perencanaan.
5. **Tanggal dokumen** — wajib bila relevan.
6. **Tanggal diterima** — opsional untuk dokumen masuk.
7. **Unit/bidang** — opsional/wajib sesuai kesepakatan.
8. **Pengirim/sumber** — opsional.
9. **Penerima/tujuan** — opsional.
10. **Perihal/deskripsi** — wajib atau disarankan; batasi panjang secara wajar.
11. **Kata kunci/tag** — opsional.
12. **Tingkat akses** — gunakan hanya jika aturan akses sudah ditetapkan; pilihan awal dapat berupa Internal dan Terbatas, dengan penjelasan bahwa label ini bukan penetapan klasifikasi resmi.
13. **Berkas dokumen** — wajib saat pembuatan; saat edit opsional kecuali pengguna ingin mengganti file.
14. **Catatan** — opsional.
15. **Status** — dikelola sistem; jangan izinkan perubahan sembarang oleh semua peran.

Validasi:
- Judul tidak boleh kosong.
- Kategori harus ada dan aktif.
- Tanggal harus valid; tanggal masa depan tidak otomatis dilarang karena dokumen dapat berupa rencana, tetapi beri aturan berdasarkan jenis dokumen jika diperlukan.
- Nomor dokumen tidak harus unik secara global kecuali SOP menyatakan demikian. Jika dibuat unik, tentukan cakupan keunikannya terlebih dahulu.
- Batas panjang field ditentukan konsisten pada frontend dan backend.
- Berkas hanya boleh berupa tipe yang disepakati, misalnya PDF, DOCX, XLSX, JPG, JPEG, PNG; jangan mengizinkan executable atau HTML.
- Batas ukuran awal yang disarankan 10 MB per file, dapat diubah melalui konfigurasi.
- Validasi MIME type dan signature file di backend; jangan hanya memercayai ekstensi.
- Nama file harus dinormalisasi; cegah path traversal dan nama file berbahaya.
- Tampilkan pesan validasi di dekat field terkait.

## 5.5 Detail Dokumen
Tampilkan:
- Judul dokumen.
- Nomor dokumen.
- Badge kategori dan status.
- Metadata lengkap.
- Nama berkas asli, format, ukuran, dan waktu unggah.
- Pengunggah dan waktu pembuatan/perubahan.
- Tombol unduh.
- Tombol pratinjau jika format dan browser mendukung.
- Tombol edit/arsipkan berdasarkan izin.
- Riwayat perubahan jika fitur audit/versi tersedia.

Pratinjau:
- PDF dan gambar dapat ditampilkan dengan mekanisme yang aman.
- DOCX/XLSX tidak harus dipratinjau pada MVP; sediakan unduhan.
- Jangan menyajikan file dengan header atau konfigurasi yang memungkinkan konten aktif dijalankan dari origin aplikasi.
- Jika file tidak dapat dipratinjau, tampilkan keterangan dan tombol unduh.

## 5.6 Kategori Dokumen
Untuk administrator:
- Daftar kategori.
- Tambah kategori.
- Edit nama dan deskripsi.
- Aktif/nonaktifkan kategori.
- Tampilkan jumlah dokumen per kategori bila mudah dihitung.

Aturan:
- Nama kategori wajib dan tidak boleh duplikat setelah normalisasi.
- Kategori yang telah dipakai dokumen tidak boleh dihapus permanen; nonaktifkan agar riwayat tetap konsisten.
- Kategori nonaktif tidak dapat dipilih untuk dokumen baru, tetapi tetap tampil pada detail dokumen lama.

Contoh kategori awal (data demo, dapat diubah):
- Surat Masuk
- Surat Keluar
- Laporan
- Dokumen Perencanaan
- Dokumen Teknis
- Kontrak dan Perjanjian
- Berita Acara
- Dokumentasi Kegiatan
- Lainnya

## 5.7 Manajemen Pengguna
Khusus administrator:
- Daftar pengguna dengan pencarian dan filter peran/status.
- Tambah pengguna.
- Edit nama, email, username, peran, dan status.
- Nonaktifkan akun.
- Reset kata sandi melalui mekanisme aman.
- Tampilkan waktu dibuat dan terakhir diperbarui bila tersedia.

Aturan:
- Email dan username unik.
- Peran hanya dapat dipilih dari daftar yang sah.
- Pengguna tidak dapat menaikkan perannya sendiri melalui request frontend.
- Cegah penghapusan atau penonaktifan akun administrator terakhir.
- Perubahan peran/status dicatat dalam log.
- Jangan menampilkan hash kata sandi pada respons API atau halaman.

## 5.8 Laporan dan Ekspor
Laporan MVP:
- Daftar dokumen berdasarkan rentang tanggal.
- Rekap dokumen per kategori.
- Rekap dokumen per tahun.
- Dokumen terbaru.
- Dokumen aktif dan diarsipkan bila diizinkan.

Fitur:
- Filter periode, kategori, unit/bidang, dan status.
- Tampilkan total hasil.
- Ekspor CSV atau XLSX sesuai dukungan stack yang dipilih.
- Nama file ekspor memuat jenis laporan dan tanggal pembuatan.
- Terapkan hak akses yang sama pada laporan dan daftar dokumen.
- Lindungi ekspor CSV dari formula injection: awali nilai berbahaya yang diawali `=`, `+`, `-`, atau `@` dengan perlakuan aman.
- Ekspor tidak boleh memuat path internal penyimpanan, hash, token, atau data autentikasi.

## 5.9 Log Aktivitas
Catat aktivitas penting:
- Login berhasil/gagal sesuai kebijakan.
- Logout jika tersedia.
- Pembuatan, perubahan metadata, penggantian berkas, pengarsipan, dan pemulihan dokumen.
- Pembuatan/perubahan/penonaktifan akun.
- Perubahan kategori.
- Ekspor laporan.
- Akses unduh/pratinjau jika dibutuhkan untuk audit.

Data minimal:
- ID log.
- User ID bila diketahui.
- Jenis tindakan.
- Jenis dan ID objek terkait.
- Timestamp.
- Ringkasan yang tidak mengandung rahasia.
- Informasi request minimum bila diperlukan untuk keamanan.

Aturan:
- Pengguna biasa tidak boleh mengubah atau menghapus log.
- Jangan mencatat kata sandi, token, isi file, atau data rahasia berlebihan.
- Batasi retensi log berdasarkan kebijakan instansi.
- Log bukan pengganti backup atau audit formal.

## 5.10 Pengaturan Profil
- Lihat nama, username, email, dan peran.
- Ubah informasi profil yang diizinkan.
- Ubah kata sandi dengan meminta kata sandi saat ini atau mekanisme verifikasi yang aman.
- Tidak dapat mengubah peran sendiri.
- Validasi email dan batas panjang input.

## 5.11 Halaman 403, 404, dan Error
- **403:** pengguna tidak memiliki izin.
- **404:** halaman atau dokumen tidak ditemukan; untuk dokumen sensitif, respons tidak boleh membocorkan keberadaan objek kepada pengguna tanpa izin.
- **500:** tampilkan pesan umum dan ID referensi jika tersedia; detail teknis hanya di log server.
- Tambahkan halaman maintenance/empty state bila dibutuhkan.

# 6. Model Data dan Database

Gunakan database relasional. Pilihan utama untuk implementasi baru adalah PostgreSQL; MySQL/MariaDB dapat digunakan jika stack proyek telah menetapkannya. Jangan menggunakan dua database sekaligus tanpa kebutuhan nyata.

## 6.1 Tabel `users`
Kolom:
- `id`: primary key.
- `name`: nama pengguna.
- `username`: unik.
- `email`: unik.
- `password_hash`: hash kata sandi.
- `role`: enum atau relasi peran (`admin`, `archivist`, `viewer`).
- `is_active`: boolean.
- `last_login_at`: nullable timestamp.
- `created_at`.
- `updated_at`.

## 6.2 Tabel `categories`
Kolom:
- `id`: primary key.
- `name`: nama kategori.
- `slug`: nilai unik untuk identifikasi.
- `description`: nullable.
- `is_active`: boolean.
- `created_by`: nullable foreign key ke users.
- `created_at`.
- `updated_at`.

## 6.3 Tabel `documents`
Kolom:
- `id`: primary key.
- `document_number`: nullable; jangan memaksa unik tanpa aturan bisnis yang jelas.
- `title`: wajib.
- `category_id`: foreign key ke categories.
- `document_type`: nullable.
- `document_date`: nullable atau wajib sesuai keputusan bisnis.
- `received_date`: nullable.
- `unit_name` atau `unit_id`: gunakan tabel unit terpisah hanya jika daftar unit memang perlu dikelola.
- `sender`: nullable.
- `recipient`: nullable.
- `description`: nullable.
- `tags`: gunakan tabel relasional jika perlu pencarian dan pengelolaan tag yang kuat; jika tidak, gunakan tipe yang sesuai dengan database.
- `access_level`: nilai yang ditentukan oleh kebijakan yang disepakati, bukan klaim klasifikasi resmi.
- `original_file_name`: nama file yang diberikan pengguna.
- `stored_file_name`: nama internal acak.
- `storage_path`: path relatif atau key storage; jangan mengirimkannya ke frontend.
- `mime_type`.
- `file_size`.
- `uploaded_by`: foreign key ke users.
- `status`: misalnya `active` atau `archived`.
- `archived_at`: nullable.
- `archived_by`: nullable foreign key ke users.
- `created_at`.
- `updated_at`.
- `deleted_at`: nullable jika memakai soft delete.

## 6.4 Tabel `activity_logs`
Kolom:
- `id`: primary key.
- `user_id`: nullable foreign key.
- `action`: jenis tindakan.
- `entity_type`: jenis objek.
- `entity_id`: ID objek jika tersedia.
- `description`: ringkasan aman.
- `ip_address`: nullable, simpan hanya jika diperlukan dan sesuai kebijakan privasi.
- `created_at`.

## 6.5 Tabel opsional
- `units`: jika unit/bidang perlu dikelola sebagai data master.
- `document_versions`: jika riwayat versi file masuk cakupan.
- `tags` dan `document_tags`: jika pengelolaan tag relasional dibutuhkan.
- `password_reset_tokens`: hanya jika fitur reset password melalui token diimplementasikan.
- `sessions`: tergantung mekanisme autentikasi.
- `settings`: untuk konfigurasi non-rahasia yang memang perlu diubah melalui UI.

## 6.6 Relasi inti
- Satu kategori memiliki banyak dokumen.
- Satu pengguna dapat mengunggah banyak dokumen.
- Satu pengguna dapat menghasilkan banyak log aktivitas.
- Satu dokumen dapat memiliki banyak versi jika fitur versi diaktifkan.
- Jika tabel unit digunakan, satu unit memiliki banyak dokumen.

## 6.7 Indeks dan integritas
- Primary key untuk setiap tabel.
- Foreign key dengan aturan penghapusan yang mencegah hilangnya histori tanpa sengaja.
- Indeks pada `title`, `document_number`, `category_id`, `document_date`, `status`, dan `created_at` sesuai query yang benar-benar digunakan.
- Indeks unik pada username/email dan slug kategori.
- Pertimbangkan indeks pencarian teks penuh hanya bila diperlukan dan didukung database.
- Gunakan migration yang dapat dilacak; jangan mengubah skema produksi secara manual tanpa migration.
- Pagination wajib dilakukan di server untuk dataset yang berpotensi besar.

# 7. Pengelolaan File dan Penyimpanan

## 7.1 Prinsip penyimpanan
- Pada pengembangan lokal, file dapat disimpan di direktori storage privat di luar direktori publik web.
- Jangan menaruh file arsip privat langsung di `public/` atau folder yang dapat diakses dengan menebak URL.
- Unduh/pratinjau harus melewati endpoint server yang memeriksa autentikasi dan izin.
- Path penyimpanan tidak boleh berasal langsung dari input pengguna.
- Nama file fisik sebaiknya berupa UUID atau nilai acak.
- Simpan nama asli hanya sebagai metadata yang sudah dinormalisasi.
- Siapkan konfigurasi agar penyimpanan dapat dipindah ke object storage di tahap lanjutan.

## 7.2 Validasi file
- Izinkan hanya format yang diperlukan, default: PDF, DOCX, XLSX, JPG, JPEG, PNG.
- Batas ukuran default: 10 MB per file, dapat dikonfigurasi.
- Validasi ekstensi, MIME type, dan signature/magic bytes jika tooling memungkinkan.
- Tolak executable, script, HTML, SVG aktif, arsip yang tidak dibutuhkan, serta file berbahaya.
- Jangan mempercayai `Content-Type` yang dikirim browser.
- Gunakan nama file internal acak untuk mencegah collision.
- Jika antivirus tersedia di lingkungan target, dokumentasikan integrasinya sebagai konfigurasi tambahan; jangan mengklaim pemindaian malware jika belum ada.

## 7.3 Konsistensi transaksi
- Jika metadata gagal tersimpan setelah file diunggah, hapus file sementara.
- Jika file gagal disimpan, jangan membuat record dokumen aktif yang seolah-olah memiliki file.
- Untuk perubahan file, pastikan file baru valid sebelum mengganti referensi file lama.
- Tangani file yatim melalui perintah pemeriksaan atau prosedur maintenance jika diperlukan.

## 7.4 Backup dan pemulihan
Dokumentasikan cara backup database dan folder penyimpanan secara konsisten. Uji pemulihan di lingkungan nonproduksi. Jangan menganggap backup berhasil hanya karena file backup terbentuk; lakukan pemeriksaan integritas dan uji restore berkala.

# 8. Persyaratan UI/UX

## 8.1 Arah visual
- Gaya: aplikasi administrasi pemerintahan modern, bersih, tegas, profesional, tidak ramai.
- Bahasa: Bahasa Indonesia yang baku dan mudah dipahami.
- Warna utama: navy atau biru tua untuk struktur dan navigasi; gunakan putih/abu-abu muda sebagai latar; gunakan aksen hijau atau teal secukupnya untuk status sukses/aksi positif. Hindari penggunaan warna berlebihan.
- Gunakan logo resmi hanya jika aset yang sah tersedia. Jika belum, gunakan placeholder sederhana bertuliskan nama aplikasi; jangan membuat logo yang seolah-olah resmi.
- Gunakan tipografi sans-serif yang mudah dibaca.
- Gunakan ikon konsisten dari satu pustaka ikon.
- Berikan jarak dan hierarki visual yang konsisten.

## 8.2 Layout aplikasi setelah login
Desktop:
- Sidebar kiri yang dapat diciutkan.
- Header berisi breadcrumb/judul halaman, notifikasi bila diimplementasikan, dan menu profil.
- Area konten dengan lebar dan spacing konsisten.
- Konten utama tidak terlalu padat.
- Tabel memiliki header jelas dan aksi yang mudah ditemukan.

Mobile:
- Sidebar berubah menjadi drawer/menu yang dapat dibuka.
- Form menggunakan satu kolom.
- Tabel menjadi kartu atau dapat digulir horizontal tanpa merusak layout.
- Tombol utama mudah disentuh.
- Modal tidak keluar dari viewport.

## 8.3 Navigasi
Menu default:
1. Dashboard
2. Dokumen
3. Kategori Dokumen (admin)
4. Laporan
5. Manajemen Pengguna (admin)
6. Log Aktivitas (admin)
7. Profil
8. Keluar

Menu harus mengikuti hak akses. Proteksi tetap dilakukan di backend.

## 8.4 Komponen UX wajib
- Skeleton atau indikator loading.
- Empty state dengan arahan tindakan yang relevan.
- Pesan sukses dan gagal.
- Validasi inline pada form.
- Konfirmasi untuk arsipkan/nonaktifkan tindakan.
- Pagination yang jelas.
- Badge status dengan label teks, bukan warna saja.
- Tooltip untuk ikon tanpa label.
- Focus state keyboard.
- Label input yang selalu terlihat.
- Kontras warna memadai dan tidak bergantung pada warna saja untuk menyampaikan status.
- Format tanggal konsisten, misalnya `13 Oktober 2026` untuk tampilan dan ISO untuk data/API.
- Format ukuran file mudah dibaca.
- Hindari animasi berlebihan dan elemen dekoratif yang mengganggu tugas utama.

## 8.5 Landing page
Aplikasi terutama merupakan sistem internal. Jangan membuat landing page pemasaran publik yang tidak diperlukan. Jika halaman awal publik dibutuhkan, cukup tampilkan identitas aplikasi, deskripsi singkat, dan tombol masuk tanpa menampilkan data dokumen.

# 9. Rekomendasi Teknologi

## 9.1 Aturan pemilihan stack
Sebelum membuat kode:
1. Periksa repository yang sudah ada.
2. Jika repository memiliki framework dan struktur yang berjalan, pertahankan stack tersebut kecuali ada alasan kuat untuk migrasi.
3. Jika repository kosong, gunakan stack modern yang mudah dijalankan lokal dan mudah dirawat.
4. Jangan memasang banyak library yang fungsinya tumpang tindih.
5. Jelaskan keputusan stack di README.

## 9.2 Stack default jika repository kosong
Pilihan yang direkomendasikan:
- Frontend dan backend: Next.js dengan TypeScript.
- UI: Tailwind CSS dan komponen aksesibel yang konsisten, misalnya shadcn/ui bila sesuai.
- Database: PostgreSQL.
- ORM/migration: Prisma atau Drizzle; pilih satu.
- Validasi: Zod atau validasi setara di server.
- Autentikasi: mekanisme sesi yang aman dan kompatibel dengan framework; jangan membuat kriptografi autentikasi sendiri.
- Penyimpanan file: direktori privat di server untuk development; abstraksikan storage agar mudah diganti.
- Grafik: pustaka grafik yang ringan bila grafik benar-benar diperlukan.
- Pengujian: unit/integration test sesuai stack, plus checklist manual.
- Package manager: ikuti lockfile yang sudah ada; jika kosong, pilih npm atau pnpm dan gunakan konsisten.

Stack ini adalah rekomendasi, bukan kewajiban jika repository sudah menggunakan teknologi lain.

## 9.3 Struktur kode yang disarankan
Pisahkan:
- `app/` atau folder route UI.
- `components/` untuk komponen UI reusable.
- `features/documents/` untuk fitur dokumen.
- `features/categories/` untuk kategori.
- `features/users/` untuk manajemen akun.
- `lib/` untuk autentikasi, database, validasi, logging, dan utilitas.
- `server/` atau service layer untuk aturan bisnis.
- `prisma/` atau folder migration sesuai ORM.
- `storage/` privat yang tidak diekspos sebagai static assets.
- `tests/` untuk pengujian.
- `docs/` untuk dokumentasi teknis bila diperlukan.

Jangan menempatkan semua aturan bisnis dalam satu komponen UI atau satu file besar.

# 10. Persyaratan Keamanan dan Privasi

1. Semua halaman internal dan endpoint dokumen harus memerlukan autentikasi kecuali memang dinyatakan publik.
2. Lakukan pemeriksaan role/permission di server pada setiap tindakan sensitif.
3. Gunakan ORM atau parameterized queries untuk mengurangi risiko SQL injection.
4. Lindungi operasi yang mengubah data dari CSRF sesuai mekanisme framework.
5. Gunakan cookie sesi dengan `HttpOnly`, `Secure` pada HTTPS, dan `SameSite` yang sesuai.
6. Terapkan password hashing dengan algoritma modern melalui library tepercaya.
7. Terapkan rate limiting pada login dan endpoint sensitif.
8. Validasi dan normalisasi semua input di server.
9. Cegah XSS dengan escaping output dan hindari rendering HTML mentah dari metadata.
10. Batasi CORS jika API terpisah; jangan menggunakan wildcard untuk sistem privat tanpa alasan.
11. Jangan mengirim path internal file, hash kata sandi, token, stack trace, atau rahasia ke browser.
12. Rahasia aplikasi disimpan dalam `.env` lokal yang tidak di-commit. Sediakan `.env.example` tanpa nilai rahasia.
13. Tambahkan security headers yang sesuai.
14. File arsip harus diakses melalui route yang memeriksa hak akses.
15. Jangan menulis isi dokumen lengkap ke log.
16. Audit akses unduh jika dibutuhkan berdasarkan sensitivitas dokumen.
17. Pastikan akun administrator awal dibuat secara aman.
18. Gunakan HTTPS saat deployment.
19. Buat backup dengan akses terbatas dan jangan simpan backup di direktori publik.
20. Dokumentasikan risiko dan keterbatasan sebelum aplikasi digunakan dengan dokumen dinas yang sesungguhnya.

# 11. Persyaratan Nonfungsional

## 11.1 Kinerja
- Halaman daftar menggunakan pagination server-side.
- Query menggunakan indeks sesuai kebutuhan.
- Hindari mengambil seluruh berkas ke memori hanya untuk menampilkan daftar metadata.
- Target awal: halaman daftar/dashboard terasa responsif pada data uji yang wajar di lingkungan pengembangan; jangan mengklaim SLA produksi tanpa pengujian.
- Upload menampilkan progress bila didukung.
- Laporan besar diproses dengan batas yang jelas atau mekanisme streaming bila diperlukan.

## 11.2 Keandalan
- Error ditangani secara konsisten.
- Operasi database penting menggunakan transaksi.
- Kegagalan upload tidak meninggalkan record dokumen yang rusak.
- Aplikasi menyediakan instruksi backup dan restore.
- Tidak ada tindakan destructive tanpa otorisasi dan konfirmasi.

## 11.3 Aksesibilitas
- Form mempunyai label.
- Navigasi dasar dapat digunakan dengan keyboard.
- Fokus terlihat.
- Kontras teks cukup.
- Tombol ikon memiliki label aksesibel.
- Pesan kesalahan tidak hanya dibedakan melalui warna.

## 11.4 Kompatibilitas
- Mendukung versi stabil browser modern seperti Chrome, Edge, Firefox, dan Safari.
- Tampilan responsif pada desktop, tablet, dan ponsel.
- Tidak mensyaratkan ekstensi browser khusus.

## 11.5 Maintainability
- TypeScript strict mode jika menggunakan TypeScript.
- Hindari `any` tanpa alasan dan dokumentasi.
- Aturan bisnis dipisahkan dari UI.
- Migration database disimpan dalam repository.
- Lint dan format konsisten.
- README memuat langkah instalasi, konfigurasi, migration, seed, pengujian, dan menjalankan aplikasi.

# 12. API / Server Actions

Jika menggunakan API route, susun endpoint sesuai pola framework. Contoh kontrak logis berikut bukan kewajiban nama URL tertentu:

- `POST /api/auth/login` — login.
- `POST /api/auth/logout` — logout.
- `GET /api/dashboard/summary` — ringkasan sesuai role.
- `GET /api/documents` — daftar dokumen dengan query search/filter/page/sort.
- `POST /api/documents` — membuat dokumen dan mengunggah berkas.
- `GET /api/documents/:id` — detail sesuai izin.
- `PATCH /api/documents/:id` — memperbarui metadata.
- `POST /api/documents/:id/file` — mengganti berkas jika diizinkan.
- `GET /api/documents/:id/download` — unduh file dengan otorisasi.
- `POST /api/documents/:id/archive` — arsipkan.
- `POST /api/documents/:id/restore` — pulihkan jika diizinkan.
- `GET/POST/PATCH /api/categories` — manajemen kategori.
- `GET/POST/PATCH /api/users` — manajemen pengguna oleh admin.
- `GET /api/reports/documents` — laporan dan ekspor.
- `GET /api/activity-logs` — log untuk admin.

Ketentuan:
- Validasi query parameter dan body di server.
- Gunakan status HTTP yang sesuai.
- Bentuk respons konsisten, misalnya `{ data, meta }` untuk daftar dan `{ error: { code, message } }` untuk kesalahan.
- Jangan mengembalikan detail internal pada pesan error.
- Endpoint yang memodifikasi data harus memeriksa autentikasi, izin, dan validitas input.
- Jangan mengandalkan `userId` atau `role` yang dikirim dari browser; ambil identitas pengguna dari sesi yang tervalidasi.

# 13. Data Demo dan Seed

Sediakan data seed agar UI dapat diuji tanpa memasukkan data secara manual:
- 1 administrator demo.
- 2 petugas arsip demo.
- 1 akun viewer demo.
- 5–8 kategori dokumen.
- Sekitar 10–20 metadata dokumen contoh.
- Gunakan nama, nomor, dan deskripsi yang jelas fiktif.
- Jangan memasukkan data pribadi atau dokumen asli instansi.
- Berkas demo dapat berupa PDF contoh yang tidak sensitif atau metadata dengan penanda “contoh” sesuai kebutuhan.
- Kredensial demo hanya dicantumkan dalam dokumentasi pengembangan lokal, bukan untuk deployment produksi.
- Seed harus idempotent atau memiliki instruksi yang jelas agar tidak menggandakan data setiap kali dijalankan.

# 14. Kriteria Penerimaan (Acceptance Criteria)

## 14.1 Autentikasi
- Pengguna dengan kredensial valid dan akun aktif dapat masuk.
- Pengguna dengan kredensial salah atau akun nonaktif tidak dapat masuk.
- Pengguna dapat logout dan sesi tidak lagi dapat digunakan.
- Halaman internal tidak dapat dibuka tanpa autentikasi.

## 14.2 Otorisasi
- Viewer tidak dapat membuat atau mengubah dokumen melalui UI maupun request langsung.
- Petugas tidak dapat mengelola akun atau mengubah role.
- Endpoint unduh menolak pengguna tanpa izin.
- Menyembunyikan tombol saja tidak dianggap cukup; pengujian harus mencoba akses langsung.

## 14.3 Dokumen
- Petugas dapat membuat dokumen dengan metadata valid dan file yang diizinkan.
- Sistem menolak judul kosong, kategori tidak valid, file yang tidak diizinkan, dan file di atas batas.
- Dokumen baru muncul pada daftar dan dashboard sesuai filter.
- Detail menampilkan metadata yang tersimpan dengan benar.
- Edit memperbarui data dan tercatat dalam log.
- Pengarsipan mengubah status tanpa menghapus data secara permanen.
- File hanya dapat diunduh oleh pengguna yang berwenang.

## 14.4 Pencarian dan filter
- Pencarian bekerja pada field metadata yang ditetapkan.
- Filter kategori, tahun/tanggal, dan status bekerja sesuai kombinasi.
- Pagination dan pengurutan tidak menghilangkan filter yang aktif.
- Reset filter mengembalikan daftar ke kondisi awal.
- Daftar tetap memuat data melalui pagination, bukan mengirim semua record sekaligus.

## 14.5 Kategori dan pengguna
- Admin dapat membuat dan memperbarui kategori.
- Kategori yang digunakan tidak dapat dihapus secara permanen melalui UI.
- Admin dapat membuat akun dan mengubah peran/status.
- Email/username duplikat ditolak.
- Sistem mencegah penonaktifan administrator terakhir.

## 14.6 Laporan dan audit
- Laporan sesuai dengan filter yang dipilih.
- Ekspor hanya berisi kolom yang diizinkan.
- Log aktivitas mencatat tindakan penting dengan pelaku dan waktu.
- Log tidak berisi kata sandi atau token.

## 14.7 UX dan kualitas
- Setiap halaman utama memiliki loading, error, dan empty state yang sesuai.
- Form menampilkan validasi yang dapat dipahami.
- Layout tetap dapat digunakan pada layar kecil.
- Tidak ada tombol utama yang hanya dekoratif atau tidak berfungsi.
- Tidak ada tautan navigasi yang mengarah ke halaman kosong tanpa keterangan.

# 15. Rencana Pengujian

## 15.1 Unit test
Uji fungsi:
- Validasi metadata dokumen.
- Validasi ekstensi, MIME, dan ukuran file.
- Pemeriksaan permission/role.
- Filter dan pembentukan query.
- Aturan pengarsipan.
- Pembuatan ringkasan dashboard.

## 15.2 Integration test
Uji:
- Login dan logout.
- CRUD dokumen beserta penyimpanan file.
- Konsistensi saat upload atau penyimpanan database gagal.
- Pembatasan akses dokumen.
- CRUD kategori.
- Manajemen pengguna.
- Log aktivitas.
- Ekspor laporan.

## 15.3 Pengujian manual
- Coba seluruh alur menggunakan akun setiap peran.
- Coba file dengan ekstensi tidak diizinkan.
- Coba file terlalu besar.
- Coba nama file dengan karakter khusus.
- Coba akses URL dokumen oleh pengguna tanpa izin.
- Coba form kosong, input panjang, dan tanggal tidak valid.
- Coba filter gabungan dan pagination.
- Coba tampilan desktop serta mobile.
- Coba kondisi database kosong.
- Coba restore backup pada lingkungan uji.

## 15.4 Kategori hasil
Catat setiap pengujian dengan:
- ID test.
- Skenario.
- Prasyarat.
- Langkah pengujian.
- Hasil yang diharapkan.
- Hasil aktual.
- Status Pass/Fail.
- Catatan atau screenshot bila perlu.

# 16. Urutan Implementasi

## Tahap 1 — Inspeksi dan fondasi
1. Periksa repository dan identifikasi stack.
2. Baca README, package manifest, struktur route, dan konfigurasi yang ada.
3. Jangan menimpa kode yang sudah berfungsi tanpa memahami dampaknya.
4. Tetapkan stack, struktur folder, database, dan strategi autentikasi.
5. Buat atau perbarui `.env.example`.
6. Siapkan migration dan dokumentasi setup.

## Tahap 2 — Fondasi data dan keamanan
1. Implementasikan skema database.
2. Buat migration.
3. Buat seed data demo.
4. Implementasikan login/logout dan sesi.
5. Implementasikan middleware/guard route.
6. Implementasikan helper permission di server.
7. Tambahkan error handling dan log dasar.

## Tahap 3 — Modul inti dokumen
1. CRUD kategori.
2. Upload dan penyimpanan file privat.
3. CRUD metadata dokumen.
4. Daftar, pencarian, filter, pengurutan, dan pagination.
5. Detail, pratinjau yang aman, dan download.
6. Pengarsipan logis dan log aktivitas.

## Tahap 4 — Dashboard dan administrasi
1. Dashboard berbasis query database.
2. Manajemen pengguna.
3. Laporan dan ekspor.
4. Profil pengguna.
5. UI log aktivitas.

## Tahap 5 — Penyempurnaan
1. Responsivitas dan aksesibilitas.
2. Loading/empty/error states.
3. Validasi keamanan upload.
4. Pengujian unit dan integrasi.
5. Perbaikan lint/type errors.
6. Uji alur setiap role.
7. Dokumentasi backup/restore.

## Tahap 6 — Verifikasi akhir
1. Jalankan migration dari database kosong.
2. Jalankan seed.
3. Jalankan lint, typecheck, dan test yang tersedia.
4. Jalankan aplikasi dan uji alur utama.
5. Periksa console dan log server.
6. Pastikan tidak ada rahasia di repository.
7. Laporkan fitur yang selesai, yang belum selesai, dan keterbatasannya.

# 17. Instruksi Khusus untuk OpenCode

OpenCode harus mengikuti aturan ini saat mengerjakan proyek:

1. **Baca repository terlebih dahulu.** Periksa file dan teknologi yang sudah ada sebelum memutuskan perubahan.
2. **Gunakan PRD sebagai sumber kebutuhan utama**, tetapi pertahankan fungsi lama yang tidak bertentangan.
3. **Jangan langsung membuat seluruh sistem dalam satu file.** Bangun secara modular.
4. **Jangan membuat UI palsu.** Setiap tombol, filter, form, pagination, menu, ekspor, dan aksi harus berfungsi atau secara eksplisit ditandai belum tersedia.
5. **Jangan menggunakan angka statistik hardcoded** untuk dashboard. Gunakan query database.
6. **Jangan menggunakan localStorage sebagai database utama** untuk dokumen, akun, atau hak akses.
7. **Jangan mengekspos berkas privat melalui folder publik.**
8. **Jangan hanya mengandalkan validasi frontend.** Semua validasi dan otorisasi kritis harus dilakukan di server.
9. **Jangan menyimpan password plaintext** atau memasukkan rahasia ke repository.
10. **Jangan membuat data resmi palsu.** Data demo harus fiktif dan diberi penanda.
11. **Jangan mengklaim fitur telah selesai** sebelum kode dibuat dan diuji.
12. **Jangan menambahkan fitur besar di luar cakupan** tanpa menjelaskan manfaat, biaya kompleksitas, dan meminta konfirmasi jika perubahan mengubah arah produk.
13. Setelah setiap tahap, jalankan pemeriksaan yang relevan dan perbaiki error yang ditemukan.
14. Jika ada keputusan yang belum ditentukan, pilih default yang paling sederhana dan aman, dokumentasikan asumsi di README atau `docs/decisions.md`, dan lanjutkan tanpa membuat klaim bahwa asumsi tersebut merupakan SOP resmi instansi.
15. Jika menemukan konflik antara PRD dan repository, jelaskan konflik dan pilih perubahan dengan risiko paling rendah.
16. Jangan menghapus database, data, atau file pengguna selama pengembangan tanpa persetujuan eksplisit.
17. Gunakan komponen UI reusable dan konsisten.
18. Buat `.env.example`, migration, seed, README, dan test yang relevan.
19. Jangan menambahkan API key yang memerlukan biaya atau layanan berbayar tanpa persetujuan.
20. Saat selesai, berikan ringkasan perubahan, daftar file penting, cara menjalankan, akun demo untuk lingkungan lokal, hasil test, dan pekerjaan yang masih tersisa.

## 17.1 Format laporan setiap tahap
Setelah menyelesaikan satu tahap, laporkan:
- **Selesai:** fitur dan komponen yang benar-benar dibuat.
- **File penting:** daftar file yang dibuat/diubah.
- **Verifikasi:** perintah lint/typecheck/test yang dijalankan dan hasilnya.
- **Asumsi:** keputusan yang belum memiliki konfirmasi dari pemilik kebutuhan.
- **Belum selesai:** bug atau fitur yang belum berfungsi.
- **Langkah berikutnya:** tahap yang akan dilakukan.

## 17.2 Prioritas saat terjadi keterbatasan
Urutan prioritas:
1. Keamanan dan integritas dokumen.
2. Autentikasi dan otorisasi.
3. Pengelolaan metadata dan file.
4. Pencarian dan akses dokumen.
5. Log aktivitas.
6. Dashboard dan laporan.
7. Detail visual dan fitur tambahan.

# 18. Definition of Done

Proyek MVP dianggap selesai jika:
- Aplikasi dapat dijalankan mengikuti README pada lingkungan pengembangan yang bersih.
- Migration berhasil diterapkan pada database kosong.
- Seed demo berjalan sesuai instruksi.
- Login/logout dan role-based access berfungsi.
- CRUD dokumen, upload, detail, pencarian, filter, download, dan pengarsipan berfungsi.
- Dokumen privat tidak dapat diakses tanpa izin.
- Kategori dan manajemen pengguna berfungsi sesuai role.
- Dashboard mengambil angka dari database.
- Laporan dan ekspor menghasilkan data sesuai filter dan izin.
- Log aktivitas mencatat tindakan penting.
- Form memiliki validasi dan pesan kesalahan yang memadai.
- Layout responsif pada desktop dan ponsel.
- Lint/typecheck/test yang tersedia lulus atau kegagalannya didokumentasikan secara eksplisit.
- Tidak ada rahasia atau kredensial produksi di repository.
- Terdapat dokumentasi setup, konfigurasi, backup, dan restore.
- Laporan akhir menyatakan dengan jujur apa yang sudah dan belum diuji.

---

# 19. Prompt Awal untuk OpenCode

Setelah menyimpan dokumen ini sebagai `prd.md` di root repository, berikan instruksi berikut kepada OpenCode:

> Baca seluruh isi `prd.md` dan periksa struktur repository saat ini sebelum menulis kode. Bangun aplikasi Sistem Informasi Pengarsipan Dokumen Berbasis Web sesuai PRD dengan pendekatan bertahap. Pertahankan stack dan fitur existing yang masih relevan. Jika repository kosong, gunakan stack default yang direkomendasikan dalam PRD. Mulai dari inspeksi repository, laporkan stack dan rencana implementasi singkat, kemudian kerjakan Tahap 1 dan Tahap 2 terlebih dahulu. Jangan membuat seluruh fitur sekaligus sebelum fondasi database, autentikasi, dan otorisasi benar. Pastikan semua tindakan sensitif divalidasi di server, dokumen disimpan secara privat, dan dashboard menggunakan data database nyata. Jalankan lint, typecheck, dan test yang tersedia setelah perubahan. Jangan menyatakan fitur selesai jika belum diuji. Setelah tahap selesai, berikan ringkasan file, hasil verifikasi, asumsi, dan langkah berikutnya. Jangan menghapus file atau data existing tanpa persetujuan.

