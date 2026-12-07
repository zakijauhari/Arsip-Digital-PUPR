/**
 * Data awal (seed) ArsipDigital-PUPR.
 *
 * - IDEMPOTEN: dapat dijalankan berulang kali tanpa menggandakan data.
 *   Dokumen dicocokkan berdasarkan nomor dokumen; log aktivitas memakai
 *   ID tetap sehingga selalu dapat diperbarui, bukan diduplikasi.
 * - Seluruh data (akun, kategori, dokumen, log) bersifat SINTETIS untuk
 *   keperluan pengembangan dan demonstrasi — bukan arsip resmi instansi.
 * - Kredensial akun dibaca dari variabel lingkungan (bukan hardcoded).
 *   Salin .env.example menjadi .env dan sesuaikan nilainya.
 */
import "dotenv/config";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { hashPassword } from "../lib/password";
import { ROLES } from "../lib/roles";
import { slugify } from "../lib/slug";
import { formatDateID } from "../lib/format";

const DATABASE_URL = process.env.DATABASE_URL ?? "file:./dev.db";

// Sama seperti lib/storage.ts (tanpa impor "server-only" agar seed dapat jalan).
const STORAGE_ROOT = process.env.STORAGE_ROOT ?? "storage/private";
function storageRootPath(): string {
  return path.isAbsolute(STORAGE_ROOT)
    ? STORAGE_ROOT
    : path.join(process.cwd(), STORAGE_ROOT);
}

const adapter = new PrismaBetterSqlite3({ url: DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === "") {
    throw new Error(
      `Variabel lingkungan ${key} belum diisi. Salin .env.example menjadi .env lalu lengkapi.`,
    );
  }
  return value;
}

/** Meloloskan teks agar aman di dalam literal string PDF. */
function pdfEscape(value: string): string {
  return value
    .replace(/[\\()]/g, (c) => `\\${c}`)
    .replace(/[^\x20-\x7e]/g, " ");
}

/**
 * Membuat PDF satu halaman yang valid, menyerupai lembar dokumen dinas
 * (kop instansi, judul, nomor, tanggal). Xref dihitung benar agar berkas
 * dapat dipratinjau di peramban.
 */
function documentPdf(meta: {
  title: string;
  documentNumber: string;
  dateText: string;
  unitName: string;
}): Buffer {
  const lines: { text: string; size: number; bold?: boolean; gap: number }[] = [
    { text: "DINAS PEKERJAAN UMUM DAN PENATAAN RUANG", size: 12, bold: true, gap: 16 },
    { text: "PROVINSI RIAU", size: 12, bold: true, gap: 34 },
    { text: meta.title, size: 14, bold: true, gap: 24 },
    { text: `Nomor: ${meta.documentNumber}`, size: 11, gap: 18 },
    { text: `Tanggal: ${meta.dateText}`, size: 11, gap: 18 },
    { text: `Unit: ${meta.unitName}`, size: 11, gap: 40 },
    { text: "Berkas ini merupakan arsip digital pada sistem ArsipDigital-PUPR.", size: 10, gap: 15 },
    { text: "Disimpan dan dikelola sesuai ketentuan kearsipan yang berlaku.", size: 10, gap: 15 },
  ];

  let y = 780;
  let content = "BT\n";
  for (const line of lines) {
    content += `/${line.bold ? "F2" : "F1"} ${line.size} Tf\n`;
    content += `1 0 0 1 60 ${y} Tm\n`;
    content += `(${pdfEscape(line.text)}) Tj\n`;
    y -= line.gap;
  }
  content += "ET";

  const contentLength = Buffer.byteLength(content, "latin1");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${contentLength} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

const CATEGORY_NAMES = [
  "Surat Masuk",
  "Surat Keluar",
  "Surat Keputusan (SK)",
  "Laporan",
  "Peraturan",
  "Berita Acara",
  "Kontrak",
  "Manual / Petunjuk Teknis",
];

const DOWNLOAD_IP = "10.10.20.15";
const ADMIN_IP = "10.10.20.4";

type DemoDocument = {
  categorySlug: string;
  title: string;
  documentNumber: string;
  documentType: string;
  documentDate: string;
  /** Tanggal unggah (createdAt) — menentukan tren bulanan dashboard. */
  createdAt: string;
  unitName: string;
  sender: string;
  recipient: string;
  description: string;
  tags: string;
  accessLevel: "internal" | "restricted";
  status?: "active" | "archived";
  archivedAt?: string;
  note?: string;
  uploader: "petugas" | "petugas2" | "admin";
};

/**
 * Daftar dokumen contoh. Tanggal `documentDate` dan `createdAt` dibuat
 * menyebar (Nov 2025 – Okt 2026) agar grafik tren dan laporan dashboard
 * terlihat wajar.
 */
const DOCUMENTS: DemoDocument[] = [
  {
    categorySlug: "surat-masuk",
    title: "Undangan Rapat Koordinasi Perencanaan Jalan Provinsi",
    documentNumber: "UM.01/0023/PUPR/2025",
    documentType: "Surat Masuk",
    documentDate: "2025-11-04",
    createdAt: "2025-11-05T08:20:00+07:00",
    unitName: "Sekretariat",
    sender: "Biro Perencanaan Setda Provinsi Riau",
    recipient: "Kepala Dinas PUPR Provinsi Riau",
    description:
      "Undangan rapat koordinasi penyusunan rencana pembangunan jalan provinsi tahun anggaran berikutnya.",
    tags: "rapat,koordinasi,perencanaan",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "manual-petunjuk-teknis",
    title: "Petunjuk Teknis Penomoran dan Registrasi Arsip",
    documentNumber: "JUK.02/0004/PUPR/2025",
    documentType: "Petunjuk Teknis",
    documentDate: "2025-11-20",
    createdAt: "2025-11-21T10:05:00+07:00",
    unitName: "Sekretariat",
    sender: "Kepala Dinas PUPR Provinsi Riau",
    recipient: "Seluruh Bidang",
    description:
      "Panduan penomoran surat dan registrasi arsip agar penataan dokumen konsisten di setiap unit kerja.",
    tags: "juknis,arsip,penomoran",
    accessLevel: "internal",
    status: "archived",
    archivedAt: "2026-04-10T09:00:00+07:00",
    note: "Digantikan oleh juknis pemeliharaan rutin dan dipindahkan ke arsip inaktif.",
    uploader: "petugas",
  },
  {
    categorySlug: "surat-keputusan-sk",
    title: "SK Penetapan Panitia Pengadaan Barang dan Jasa",
    documentNumber: "SK.100/0150/PUPR/2026",
    documentType: "Surat Keputusan",
    documentDate: "2026-01-30",
    createdAt: "2026-01-31T09:40:00+07:00",
    unitName: "Sekretariat",
    sender: "Kepala Dinas PUPR Provinsi Riau",
    recipient: "Panitia Pengadaan Barang dan Jasa",
    description:
      "Penetapan susunan panitia pengadaan barang dan jasa lingkungan Dinas PUPR Provinsi Riau.",
    tags: "sk,pengadaan,panitia",
    accessLevel: "internal",
    uploader: "admin",
  },
  {
    categorySlug: "surat-masuk",
    title: "Permohonan Data Teknis Jembatan Sungai Siak",
    documentNumber: "UM.02/0041/PUPR/2026",
    documentType: "Surat Masuk",
    documentDate: "2026-02-05",
    createdAt: "2026-02-06T08:15:00+07:00",
    unitName: "Bidang Bina Marga",
    sender: "Balai Besar Wilayah Sungai",
    recipient: "Kepala Dinas PUPR Provinsi Riau",
    description:
      "Permohonan data teknis dan gambar rencana jembatan Sungai Siak untuk keperluan kajian lintas instansi.",
    tags: "permohonan,teknis,jembatan",
    accessLevel: "internal",
    status: "archived",
    archivedAt: "2026-07-02T14:30:00+07:00",
    note: "Permohonan telah ditindaklanjuti; salinan disimpan sebagai rekam jejak.",
    uploader: "petugas",
  },
  {
    categorySlug: "laporan",
    title: "Laporan Bulanan Kearsipan Bidang Bina Marga",
    documentNumber: "LAP/0226/PUPR/2026",
    documentType: "Laporan",
    documentDate: "2026-02-27",
    createdAt: "2026-02-28T15:10:00+07:00",
    unitName: "Bidang Bina Marga",
    sender: "Bidang Bina Marga",
    recipient: "Sekretariat",
    description:
      "Rekapitulasi jumlah dokumen masuk, keluar, dan dokumen teknis yang diarsipkan selama satu bulan.",
    tags: "laporan,bulanan,bina-marga",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "peraturan",
    title: "Peraturan Teknis Penyimpanan Arsip Inaktif",
    documentNumber: "PER.03/0008/PUPR/2026",
    documentType: "Peraturan",
    documentDate: "2026-03-11",
    createdAt: "2026-03-12T09:25:00+07:00",
    unitName: "Sekretariat",
    sender: "Kepala Dinas PUPR Provinsi Riau",
    recipient: "Seluruh Bidang",
    description:
      "Ketentuan teknis penyimpanan, pemindahan, dan pemusnahan arsip inaktif di lingkungan dinas.",
    tags: "peraturan,arsip-inaktif,retensi",
    accessLevel: "internal",
    uploader: "admin",
  },
  {
    categorySlug: "surat-keluar",
    title: "Jawaban Permohonan Data Perencanaan Drainase",
    documentNumber: "UM.05/0121/PUPR/2026",
    documentType: "Surat Keluar",
    documentDate: "2026-02-20",
    createdAt: "2026-02-21T11:00:00+07:00",
    unitName: "Bidang Cipta Karya",
    sender: "Bidang Cipta Karya",
    recipient: "Konsultan Perencana Kawasan Permukiman",
    description:
      "Penyampaian data perencanaan drainase kawasan permukiman sesuai permohonan tertulis.",
    tags: "surat-keluar,drainase,cipta-karya",
    accessLevel: "internal",
    uploader: "petugas2",
  },
  {
    categorySlug: "berita-acara",
    title: "Berita Acara Serah Terima Pekerjaan Peningkatan Jalan",
    documentNumber: "BA.07/0012/PUPR/2026",
    documentType: "Berita Acara",
    documentDate: "2026-03-30",
    createdAt: "2026-03-31T16:20:00+07:00",
    unitName: "Bidang Bina Marga",
    sender: "Panitia Pemeriksa Hasil Pekerjaan",
    recipient: "Penyedia Jasa",
    description:
      "Berita acara serah terima pekerjaan peningkatan jalan beserta catatan hasil pemeriksaan lapangan.",
    tags: "berita-acara,serah-terima,jalan",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "surat-keluar",
    title: "Pengantar Dokumen Kontrak Pekerjaan Jalan",
    documentNumber: "UM.06/0150/PUPR/2026",
    documentType: "Surat Keluar",
    documentDate: "2026-04-02",
    createdAt: "2026-04-03T08:45:00+07:00",
    unitName: "Bidang Bina Marga",
    sender: "Bidang Bina Marga",
    recipient: "Bagian Keuangan",
    description:
      "Pengantar penyerahan dokumen kontrak pekerjaan jalan untuk proses administrasi pembayaran.",
    tags: "surat-keluar,kontrak,keuangan",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "laporan",
    title: "Laporan Triwulan I Pelaksanaan Anggaran",
    documentNumber: "LAP/0410/PUPR/2026",
    documentType: "Laporan",
    documentDate: "2026-04-10",
    createdAt: "2026-04-11T13:35:00+07:00",
    unitName: "Sekretariat",
    sender: "Subbagian Perencanaan dan Keuangan",
    recipient: "Kepala Dinas PUPR Provinsi Riau",
    description:
      "Laporan realisasi pelaksanaan anggaran triwulan I beserta analisis capaian kinerja.",
    tags: "laporan,triwulan,anggaran",
    accessLevel: "internal",
    status: "archived",
    archivedAt: "2026-08-01T10:00:00+07:00",
    note: "Dokumen periodik; versi final telah dilaporkan dan diarsipkan.",
    uploader: "petugas2",
  },
  {
    categorySlug: "kontrak",
    title: "Kontrak Preservasi Jalan Ruas Pekanbaru - Bangkinang",
    documentNumber: "KTR.01/0033/PUPR/2026",
    documentType: "Kontrak",
    documentDate: "2026-04-22",
    createdAt: "2026-04-24T09:10:00+07:00",
    unitName: "Bidang Bina Marga",
    sender: "Dinas PUPR Provinsi Riau",
    recipient: "Penyedia Jasa",
    description:
      "Dokumen kontrak pekerjaan preservasi jalan pada ruas Pekanbaru - Bangkinang beserta lampiran.",
    tags: "kontrak,preservasi,jalan",
    accessLevel: "restricted",
    uploader: "petugas",
  },
  {
    categorySlug: "surat-masuk",
    title: "Nota Dinas Usulan Pemeliharaan Gedung Kantor",
    documentNumber: "UM.04/0089/PUPR/2026",
    documentType: "Surat Masuk",
    documentDate: "2026-05-06",
    createdAt: "2026-05-07T08:30:00+07:00",
    unitName: "Sekretariat",
    sender: "Subbagian Umum dan Kepegawaian",
    recipient: "Kepala Dinas PUPR Provinsi Riau",
    description:
      "Usulan pemeliharaan berkala gedung kantor termasuk perbaikan atap dan pengecatan ruang layanan.",
    tags: "nota-dinas,pemeliharaan,gedung",
    accessLevel: "internal",
    status: "archived",
    archivedAt: "2026-09-05T09:15:00+07:00",
    note: "Pekerjaan telah dilaksanakan; arsip disimpan untuk pertanggungjawaban.",
    uploader: "petugas",
  },
  {
    categorySlug: "manual-petunjuk-teknis",
    title: "Petunjuk Teknis Pemeliharaan Rutin Jalan",
    documentNumber: "JUK.03/0019/PUPR/2026",
    documentType: "Petunjuk Teknis",
    documentDate: "2026-05-28",
    createdAt: "2026-05-29T10:50:00+07:00",
    unitName: "Bidang Bina Marga",
    sender: "Bidang Bina Marga",
    recipient: "UPT Pengelolaan Jalan",
    description:
      "Panduan teknis pekerjaan pemeliharaan rutin jalan beserta standar mutu dan keselamatan kerja.",
    tags: "juknis,pemeliharaan,jalan",
    accessLevel: "internal",
    uploader: "petugas2",
  },
  {
    categorySlug: "surat-keluar",
    title: "Undangan Rapat Evaluasi Progres Pekerjaan",
    documentNumber: "UM.07/0198/PUPR/2026",
    documentType: "Surat Keluar",
    documentDate: "2026-06-11",
    createdAt: "2026-06-12T09:05:00+07:00",
    unitName: "Sekretariat",
    sender: "Sekretariat",
    recipient: "Seluruh Pejabat Pembuat Komitmen",
    description:
      "Undangan rapat evaluasi progres fisik dan keuangan pekerjaan berjalan semester pertama.",
    tags: "undangan,evaluasi,progres",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "berita-acara",
    title: "Berita Acara Rapat Koordinasi Perencanaan Tahun 2027",
    documentNumber: "BA.08/0044/PUPR/2026",
    documentType: "Berita Acara",
    documentDate: "2026-06-24",
    createdAt: "2026-06-25T15:45:00+07:00",
    unitName: "Sekretariat",
    sender: "Sekretariat",
    recipient: "Seluruh Bidang",
    description:
      "Hasil kesepakatan rapat koordinasi penyusunan rencana kerja dan anggaran tahun berikutnya.",
    tags: "berita-acara,rakor,perencanaan",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "surat-keputusan-sk",
    title: "SK Tim Pengendali Mutu Pekerjaan Preservasi Jalan",
    documentNumber: "SK.102/0333/PUPR/2026",
    documentType: "Surat Keputusan",
    documentDate: "2026-07-14",
    createdAt: "2026-07-15T09:30:00+07:00",
    unitName: "Bidang Bina Marga",
    sender: "Kepala Dinas PUPR Provinsi Riau",
    recipient: "Tim Pengendali Mutu",
    description:
      "Penetapan tim pengendali mutu untuk mengawasi pekerjaan preservasi jalan pada ruas provinsi.",
    tags: "sk,pengendalian-mutu,preservasi",
    accessLevel: "internal",
    uploader: "admin",
  },
  {
    categorySlug: "laporan",
    title: "Laporan Progres Fisik Revitalisasi Taman Kota",
    documentNumber: "LAP/0755/PUPR/2026",
    documentType: "Laporan",
    documentDate: "2026-07-25",
    createdAt: "2026-07-26T14:05:00+07:00",
    unitName: "Bidang Cipta Karya",
    sender: "Bidang Cipta Karya",
    recipient: "Kepala Dinas PUPR Provinsi Riau",
    description:
      "Laporan mingguan progres fisik pekerjaan revitalisasi taman kota beserta dokumentasi foto.",
    tags: "laporan,progres,cipta-karya",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "kontrak",
    title: "Kontrak Pengawasan Pembangunan Drainase Permukiman",
    documentNumber: "KTR.02/0057/PUPR/2026",
    documentType: "Kontrak",
    documentDate: "2026-08-05",
    createdAt: "2026-08-07T10:20:00+07:00",
    unitName: "Bidang Cipta Karya",
    sender: "Dinas PUPR Provinsi Riau",
    recipient: "Konsultan Pengawas",
    description:
      "Kontrak jasa pengawasan pembangunan drainase kawasan permukiman beserta lingkup dan jadwal.",
    tags: "kontrak,pengawasan,drainase",
    accessLevel: "restricted",
    uploader: "petugas2",
  },
  {
    categorySlug: "peraturan",
    title: "Salinan Peraturan Daerah tentang Rencana Tata Ruang Wilayah",
    documentNumber: "PER.05/0021/PUPR/2026",
    documentType: "Peraturan",
    documentDate: "2026-08-19",
    createdAt: "2026-08-20T09:15:00+07:00",
    unitName: "Bidang Penataan Ruang",
    sender: "Bidang Penataan Ruang",
    recipient: "Seluruh Bidang",
    description:
      "Salinan peraturan daerah mengenai rencana tata ruang wilayah sebagai acuan penataan ruang.",
    tags: "peraturan,rtrw,tata-ruang",
    accessLevel: "internal",
    status: "archived",
    archivedAt: "2026-10-01T11:00:00+07:00",
    note: "Digantikan oleh salinan versi pemutakhiran; disimpan sebagai arsip inaktif.",
    uploader: "petugas",
  },
  {
    categorySlug: "laporan",
    title: "Laporan Akhir Pengawasan Normalisasi Sungai",
    documentNumber: "LAP/0902/PUPR/2026",
    documentType: "Laporan",
    documentDate: "2026-09-03",
    createdAt: "2026-09-04T13:50:00+07:00",
    unitName: "Bidang Sumber Daya Air",
    sender: "Bidang Sumber Daya Air",
    recipient: "Kepala Dinas PUPR Provinsi Riau",
    description:
      "Laporan akhir hasil pengawasan pekerjaan normalisasi sungai beserta rekomendasi tindak lanjut.",
    tags: "laporan,normalisasi,sda",
    accessLevel: "restricted",
    uploader: "petugas",
  },
  {
    categorySlug: "berita-acara",
    title: "Berita Acara Pemeriksaan Kelayakan Bangunan Gedung",
    documentNumber: "BA.09/0061/PUPR/2026",
    documentType: "Berita Acara",
    documentDate: "2026-09-15",
    createdAt: "2026-09-16T15:25:00+07:00",
    unitName: "Bidang Cipta Karya",
    sender: "Tim Pemeriksa Kelayakan",
    recipient: "Sekretariat",
    description:
      "Hasil pemeriksaan kelayakan fungsi dan keselamatan bangunan gedung milik dinas.",
    tags: "berita-acara,kelayakan,gedung",
    accessLevel: "internal",
    uploader: "petugas2",
  },
  {
    categorySlug: "surat-keluar",
    title: "Undangan Penyerahan Dokumen Hasil Pekerjaan",
    documentNumber: "UM.10/0264/PUPR/2026",
    documentType: "Surat Keluar",
    documentDate: "2026-10-06",
    createdAt: "2026-10-07T08:40:00+07:00",
    unitName: "Sekretariat",
    sender: "Sekretariat",
    recipient: "Penyedia Jasa",
    description:
      "Undangan penyerahan dokumen hasil pekerjaan untuk keperluan verifikasi dan pengarsipan.",
    tags: "undangan,penyerahan,dokumen",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "laporan",
    title: "Laporan Monitoring Arsip Triwulan III",
    documentNumber: "LAP/1001/PUPR/2026",
    documentType: "Laporan",
    documentDate: "2026-10-09",
    createdAt: "2026-10-10T10:15:00+07:00",
    unitName: "Sekretariat",
    sender: "Subbagian Umum dan Kepegawaian",
    recipient: "Kepala Dinas PUPR Provinsi Riau",
    description:
      "Rekapitulasi pemantauan arsip triwulan III: jumlah dokumen, kategori, dan status penyimpanan.",
    tags: "laporan,monitoring,arsip",
    accessLevel: "internal",
    uploader: "petugas",
  },
  {
    categorySlug: "surat-masuk",
    title: "Pemberitahuan Jadwal Audit Kearsipan Internal",
    documentNumber: "UM.11/0301/PUPR/2026",
    documentType: "Surat Masuk",
    documentDate: "2026-10-13",
    createdAt: "2026-10-13T09:00:00+07:00",
    unitName: "Sekretariat",
    sender: "Inspektorat Provinsi Riau",
    recipient: "Kepala Dinas PUPR Provinsi Riau",
    description:
      "Pemberitahuan jadwal dan lingkup audit kearsipan internal beserta daftar dokumen yang disiapkan.",
    tags: "surat-masuk,audit,kearsipan",
    accessLevel: "restricted",
    uploader: "petugas",
  },
];

/** Log aktivitas contoh (ID tetap agar idempoten). */
type DemoLog = {
  id: string;
  action: string;
  user: "admin" | "petugas" | "petugas2" | "pimpinan" | null;
  entityType?: string;
  entityId?: string;
  description: string;
  ipAddress?: string;
  createdAt: string;
};

const NOW = new Date("2026-10-15T09:30:00+07:00");

const ACTIVITY_LOGS: DemoLog[] = [
  { id: "seed-log-01", action: "auth.login.success", user: "admin", entityType: "session", description: "Berhasil masuk sebagai administrator.", ipAddress: ADMIN_IP, createdAt: "2026-10-15T08:02:00+07:00" },
  { id: "seed-log-02", action: "auth.login.success", user: "petugas", entityType: "session", description: "Berhasil masuk sebagai petugas arsip.", ipAddress: DOWNLOAD_IP, createdAt: "2026-10-15T07:55:00+07:00" },
  { id: "seed-log-03", action: "report.export", user: "admin", entityType: "report", description: "Mengekspor laporan XLSX periode Triwulan III (54 dokumen).", ipAddress: ADMIN_IP, createdAt: "2026-10-14T15:20:00+07:00" },
  { id: "seed-log-04", action: "document.download", user: "pimpinan", entityType: "document", description: "Mengunduh berkas dokumen arsip.", ipAddress: "10.10.20.31", createdAt: "2026-10-14T13:05:00+07:00" },
  { id: "seed-log-05", action: "document.create", user: "petugas", entityType: "document", description: "Menambahkan dokumen baru ke arsip.", ipAddress: DOWNLOAD_IP, createdAt: "2026-10-13T09:02:00+07:00" },
  { id: "seed-log-06", action: "category.update", user: "admin", entityType: "category", description: "Memperbarui keterangan kategori dokumen.", ipAddress: ADMIN_IP, createdAt: "2026-10-12T11:40:00+07:00" },
  { id: "seed-log-07", action: "document.preview", user: "petugas2", entityType: "document", description: "Membuka pratinjau berkas dokumen.", ipAddress: "10.10.20.22", createdAt: "2026-10-12T10:12:00+07:00" },
  { id: "seed-log-08", action: "auth.logout", user: "petugas", entityType: "session", description: "Keluar dari aplikasi.", ipAddress: DOWNLOAD_IP, createdAt: "2026-10-11T16:40:00+07:00" },
  { id: "seed-log-09", action: "document.archive", user: "petugas", entityType: "document", description: "Mengarsipkan dokumen periodik yang sudah selesai.", ipAddress: DOWNLOAD_IP, createdAt: "2026-10-10T14:15:00+07:00" },
  { id: "seed-log-10", action: "user.update", user: "admin", entityType: "user", description: "Memperbarui data akun pengguna.", ipAddress: ADMIN_IP, createdAt: "2026-10-09T09:50:00+07:00" },
  { id: "seed-log-11", action: "document.create", user: "petugas", entityType: "document", description: "Menambahkan laporan monitoring arsip triwulan III.", ipAddress: DOWNLOAD_IP, createdAt: "2026-10-10T10:18:00+07:00" },
  { id: "seed-log-12", action: "document.download", user: "petugas", entityType: "document", description: "Mengunduh berkas dokumen untuk verifikasi.", ipAddress: DOWNLOAD_IP, createdAt: "2026-10-08T13:30:00+07:00" },
  { id: "seed-log-13", action: "profile.update", user: "petugas2", entityType: "user", description: "Memperbarui profil pengguna.", ipAddress: "10.10.20.22", createdAt: "2026-10-07T15:05:00+07:00" },
  { id: "seed-log-14", action: "document.update", user: "petugas2", entityType: "document", description: "Memperbarui metadata dokumen.", ipAddress: "10.10.20.22", createdAt: "2026-10-06T09:35:00+07:00" },
  { id: "seed-log-15", action: "auth.login.failed", user: null, entityType: "session", description: "Percobaan masuk gagal (kata sandi salah).", ipAddress: "10.10.20.99", createdAt: "2026-10-05T08:10:00+07:00" },
  { id: "seed-log-16", action: "report.export", user: "petugas", entityType: "report", description: "Mengekspor laporan CSV periode September.", ipAddress: DOWNLOAD_IP, createdAt: "2026-10-03T14:00:00+07:00" },
  { id: "seed-log-17", action: "document.restore", user: "admin", entityType: "document", description: "Memulihkan dokumen dari arsip inaktif.", ipAddress: ADMIN_IP, createdAt: "2026-10-02T10:45:00+07:00" },
  { id: "seed-log-18", action: "user.create", user: "admin", entityType: "user", description: "Menambahkan akun petugas arsip baru.", ipAddress: ADMIN_IP, createdAt: "2026-09-30T09:20:00+07:00" },
];

async function main(): Promise<void> {
  const adminPassword = requireEnv("SEED_ADMIN_PASSWORD");
  const staffPassword = requireEnv("SEED_STAFF_PASSWORD");
  const viewerPassword = requireEnv("SEED_VIEWER_PASSWORD");

  // --- Pengguna -----------------------------------------------------------
  const adminUsername = requireEnv("SEED_ADMIN_USERNAME").toLowerCase();

  const [adminPasswordHash, staffPasswordHash, viewerPasswordHash] = await Promise.all([
    hashPassword(adminPassword),
    hashPassword(staffPassword),
    hashPassword(viewerPassword),
  ]);

  const admin = await prisma.user.upsert({
    where: { username: adminUsername },
    update: {
      name: requireEnv("SEED_ADMIN_NAME"),
      email: requireEnv("SEED_ADMIN_EMAIL").toLowerCase(),
      role: ROLES.ADMIN,
      isActive: true,
      passwordHash: adminPasswordHash,
    },
    create: {
      name: requireEnv("SEED_ADMIN_NAME"),
      username: adminUsername,
      email: requireEnv("SEED_ADMIN_EMAIL").toLowerCase(),
      role: ROLES.ADMIN,
      passwordHash: adminPasswordHash,
    },
  });

  const petugas = await prisma.user.upsert({
    where: { username: "petugas" },
    update: {
      name: "Rahmat Hidayat",
      email: "rahmat.hidayat@pupr.riau.go.id",
      role: ROLES.ARCHIVIST,
      isActive: true,
      passwordHash: staffPasswordHash,
    },
    create: {
      name: "Rahmat Hidayat",
      username: "petugas",
      email: "rahmat.hidayat@pupr.riau.go.id",
      role: ROLES.ARCHIVIST,
      passwordHash: staffPasswordHash,
    },
  });

  const petugas2 = await prisma.user.upsert({
    where: { username: "petugas2" },
    update: {
      name: "Sari Wulandari",
      email: "sari.wulandari@pupr.riau.go.id",
      role: ROLES.ARCHIVIST,
      isActive: true,
      passwordHash: staffPasswordHash,
    },
    create: {
      name: "Sari Wulandari",
      username: "petugas2",
      email: "sari.wulandari@pupr.riau.go.id",
      role: ROLES.ARCHIVIST,
      passwordHash: staffPasswordHash,
    },
  });

  const pimpinan = await prisma.user.upsert({
    where: { username: "pimpinan" },
    update: {
      name: "Bambang Sutrisno",
      email: "bambang.sutrisno@pupr.riau.go.id",
      role: ROLES.VIEWER,
      isActive: true,
      passwordHash: viewerPasswordHash,
    },
    create: {
      name: "Bambang Sutrisno",
      username: "pimpinan",
      email: "bambang.sutrisno@pupr.riau.go.id",
      role: ROLES.VIEWER,
      passwordHash: viewerPasswordHash,
    },
  });

  const uploaders = { admin, petugas, petugas2 } as const;

  // --- Kategori -----------------------------------------------------------
  for (const name of CATEGORY_NAMES) {
    await prisma.category.upsert({
      where: { slug: slugify(name) },
      update: { name, isActive: true, description: `Kategori arsip: ${name}.` },
      create: {
        name,
        slug: slugify(name),
        description: `Kategori arsip: ${name}.`,
        createdById: admin.id,
      },
    });
  }

  // --- Bersihkan dokumen contoh lama (penanda DEMO) -----------------------
  // Dataset awal yang lama memakai penanda "DEMO"/"Contoh". Dibersihkan agar
  // tidak tercampur dengan data yang baru (beserta berkas fisiknya).
  const legacyDocs = await prisma.document.findMany({
    where: {
      OR: [
        { documentNumber: { contains: "PUPR-DEMO" } },
        { title: { startsWith: "DEMO - " } },
      ],
    },
    select: { id: true, storagePath: true },
  });
  for (const legacy of legacyDocs) {
    const absolute = path.join(storageRootPath(), legacy.storagePath);
    await rm(absolute, { force: true }).catch(() => undefined);
  }
  if (legacyDocs.length > 0) {
    await prisma.document.deleteMany({
      where: { id: { in: legacyDocs.map((item) => item.id) } },
    });
  }

  // --- Dokumen ------------------------------------------------------------
  for (const demo of DOCUMENTS) {
    const category = await prisma.category.findUnique({
      where: { slug: demo.categorySlug },
    });
    if (!category) continue;

    const documentDate = new Date(`${demo.documentDate}T00:00:00+07:00`);
    const createdAt = new Date(demo.createdAt);
    const archivedAt = demo.archivedAt ? new Date(demo.archivedAt) : null;

    const buffer = documentPdf({
      title: demo.title,
      documentNumber: demo.documentNumber,
      dateText: formatDateID(documentDate),
      unitName: demo.unitName,
    });

    const storedFileName = `${slugify(demo.documentNumber)}.pdf`;
    const relativePath = `arsip/${storedFileName}`;
    const absolutePath = path.join(storageRootPath(), relativePath);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, buffer);

    const data = {
      title: demo.title,
      documentNumber: demo.documentNumber,
      categoryId: category.id,
      documentType: demo.documentType,
      documentDate,
      receivedDate: demo.categorySlug === "surat-masuk" ? documentDate : null,
      unitName: demo.unitName,
      sender: demo.sender,
      recipient: demo.recipient,
      description: demo.description,
      tags: demo.tags,
      note: demo.note ?? null,
      accessLevel: demo.accessLevel,
      originalFileName: `${demo.documentNumber}.pdf`,
      storedFileName,
      storagePath: relativePath,
      mimeType: "application/pdf",
      fileSize: buffer.byteLength,
      status: demo.status ?? "active",
      archivedAt,
      archivedById: demo.status === "archived" ? admin.id : null,
      createdAt,
    };

    const existing = await prisma.document.findFirst({
      where: { documentNumber: demo.documentNumber },
      select: { id: true },
    });

    if (existing) {
      await prisma.document.update({ where: { id: existing.id }, data });
    } else {
      await prisma.document.create({
        data: { ...data, uploadedById: uploaders[demo.uploader].id },
      });
    }
  }

  // --- Log aktivitas (ID tetap → idempoten) -------------------------------
  const logUsers = {
    admin: admin.id,
    petugas: petugas.id,
    petugas2: petugas2.id,
    pimpinan: pimpinan.id,
  } as const;

  for (const log of ACTIVITY_LOGS) {
    const userId = log.user ? logUsers[log.user] : null;
    await prisma.activityLog.upsert({
      where: { id: log.id },
      update: {
        userId,
        action: log.action,
        entityType: log.entityType ?? null,
        entityId: log.entityId ?? null,
        description: log.description,
        ipAddress: log.ipAddress ?? null,
        createdAt: new Date(log.createdAt),
      },
      create: {
        id: log.id,
        userId,
        action: log.action,
        entityType: log.entityType ?? null,
        entityId: log.entityId ?? null,
        description: log.description,
        ipAddress: log.ipAddress ?? null,
        createdAt: new Date(log.createdAt),
      },
    });
  }

  const now = NOW;
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0),
  );
  const [userCount, categoryCount, documentCount, activeCount, archivedCount, logCount, thisMonth] =
    await Promise.all([
      prisma.user.count(),
      prisma.category.count(),
      prisma.document.count(),
      prisma.document.count({ where: { status: "active" } }),
      prisma.document.count({ where: { status: "archived" } }),
      prisma.activityLog.count(),
      prisma.document.count({ where: { createdAt: { gte: monthStart } } }),
    ]);

  console.log("[seed] selesai:", {
    users: userCount,
    categories: categoryCount,
    documents: documentCount,
    activeDocuments: activeCount,
    archivedDocuments: archivedCount,
    activityLogs: logCount,
    addedThisMonth: thisMonth,
    accounts: [admin.username, petugas.username, petugas2.username, pimpinan.username],
    note: "Data bersifat sintetis untuk keperluan pengembangan.",
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error("[seed] gagal:", error);
    await prisma.$disconnect();
    process.exit(1);
  });
