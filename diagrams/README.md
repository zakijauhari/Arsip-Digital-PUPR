# Rancangan Diagram Sistem — ArsipDigital-PUPR

Folder ini berisi semua rancangan diagram sistem dalam format **Mermaid** (`.mmd`) dan hasil render **PNG** (`.png`).

## Daftar File Gambar (PNG)

| File | Tipe Diagram | Ukuran |
|------|-------------|--------|
| `erd.png` | Entity Relationship Diagram — struktur database | 229 KB |
| `dfd.png` | Data Flow Diagram — arus data sistem | 161 KB |
| `uml-class.png` | UML Class Diagram — struktur kelas/model | 222 KB |
| `uml-sequence-login.png` | UML Sequence — alur login | 145 KB |
| `uml-sequence-create-doc.png` | UML Sequence — buat dokumen baru | 127 KB |
| `uml-sequence-review.png` | UML Sequence — review pimpinan | 219 KB |
| `uml-sequence-replace-file.png` | UML Sequence — ganti berkas dokumen | 117 KB |
| `uml-activity-review.png` | UML Activity — alur bisnis review | 145 KB |
| `system-architecture.png` | Arsitektur Sistem | 194 KB |
| `rbac-matrix.png` | Matriks Akses Per Role | 321 KB |

## Sumber Mermaid (`.mmd`)

Semua file `.mmd` tersedia untuk diedit atau dirender ulang menggunakan:
- **Mermaid Live Editor**: https://mermaid.live
- **Mermaid CLI**: `mmdc -i file.mmd -o file.png`
- **VS Code Extension**: "Mermaid Preview" atau "Mermaid Markdown"

## Ringkasan Peran Pengguna

| Peran | Akses |
|-------|-------|
| **Admin** | Penuh akses: manajemen pengguna, kategori, divisi, dokumen, laporan, log aktivitas |
| **Petugas / Archivist** | Buat, edit, ganti berkas, arsipkan, ajukan review dokumen (terbatas pada divisi miliknya) |
| **Pimpinan / Viewer** | Lihat dokumen, laporan, profil, dan memberikan keputusan review (setujui/revisi/tolak) |

## Alur Fitur Utama

1. **Login**: User memasukkan kredensial → Auth Service memverifikasi → Session cookie dibuat → Redirect ke dashboard
2. **Buat Dokumen**: Petugas/Admin mengisi metadata + unggah file → Dokumen dibuat dengan versi 1 → Opsional diajukan review
3. **Edit Dokumen**: Metadata diubah → Versi baru dibuat → reviewStatus kembali ke draft (jika sebelumnya approved/rejected)
4. **Ganti Berkas**: File baru diunggah → Versi baru dibuat → File lama tetap tersimpan sebagai riwayat
5. **Review**: Pimpinan meninjau dokumen → Keputusan: Setujui / Minta Revisi / Tolak → Komentar disimpan
6. **Arsipkan/Pulihkan**: Dokumen diarsipkan (tidak dihapus) → Dapat dipulihkan kembali ke status aktif
