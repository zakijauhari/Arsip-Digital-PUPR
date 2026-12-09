/**
 * Seed idempoten ArsipDigital-PUPR (data sintetis).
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
const STORAGE_ROOT = process.env.STORAGE_ROOT ?? "storage/private";
function storageRootPath(): string { return path.isAbsolute(STORAGE_ROOT) ? STORAGE_ROOT : path.join(process.cwd(), STORAGE_ROOT); }
const adapter = new PrismaBetterSqlite3({ url: DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === "") throw new Error(`Variabel lingkungan ${key} belum diisi.`);
  return value;
}
function pdfEscape(value: string): string { return value.replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, " "); }
function documentPdf(meta: { title: string; documentNumber: string; dateText: string; divisionName: string }): Buffer {
  const lines = [
    { text: "DINAS PEKERJAAN UMUM DAN PENATAAN RUANG", size: 12, bold: true, gap: 16 },
    { text: "PROVINSI RIAU", size: 12, bold: true, gap: 34 },
    { text: meta.title, size: 14, bold: true, gap: 24 },
    { text: `Nomor: ${meta.documentNumber}`, size: 11, gap: 18 },
    { text: `Tanggal: ${meta.dateText}`, size: 11, gap: 18 },
    { text: `Divisi: ${meta.divisionName}`, size: 11, gap: 40 },
    { text: "Berkas ini merupakan arsip digital pada sistem ArsipDigital-PUPR.", size: 10, gap: 15 },
    { text: "Disimpan dan dikelola sesuai ketentuan kearsipan yang berlaku.", size: 10, gap: 15 },
  ];
  let y = 780; let content = "BT\n";
  for (const line of lines) { content += `/${line.bold ? "F2" : "F1"} ${line.size} Tf\n1 0 0 1 60 ${y} Tm\n(${pdfEscape(line.text)}) Tj\n`; y -= line.gap; }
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
  let pdf = "%PDF-1.4\n"; const offsets: number[] = [];
  objects.forEach((obj, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`; });
  const xrefOffset = pdf.length; pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

const DIVISIONS = ["Sekretariat", "Bidang Bina Marga", "Bidang Sumber Daya Air", "Bidang Cipta Karya", "Bidang Tata Ruang"] as const;
const CATEGORY_NAMES = ["Surat Masuk","Surat Keluar","Surat Keputusan (SK)","Laporan","Peraturan","Berita Acara","Kontrak","Manual / Petunjuk Teknis"];

type DemoDocument = {
  categorySlug: string; title: string; documentNumber: string; documentType: string; documentDate: string; createdAt: string;
  division: typeof DIVISIONS[number]; sender: string; recipient: string; description: string; tags: string;
  accessLevel: "public" | "division"; status?: "active" | "archived"; archivedAt?: string; note?: string;
  reviewStatus: "none" | "draft" | "in_review" | "changes_requested" | "approved" | "rejected";
  uploader: "petugas" | "petugas2" | "admin";
};

const DOCUMENTS: DemoDocument[] = [
  { categorySlug:"surat-masuk", title:"Undangan Rapat Koordinasi Perencanaan Jalan Provinsi", documentNumber:"UM.01/0023/PUPR/2025", documentType:"Surat Masuk", documentDate:"2025-11-04", createdAt:"2025-11-05T08:20:00+07:00", division:"Sekretariat", sender:"Biro Perencanaan Setda Provinsi Riau", recipient:"Kepala Dinas PUPR Provinsi Riau", description:"Undangan rapat koordinasi penyusunan rencana pembangunan jalan provinsi tahun anggaran berikutnya.", tags:"rapat,koordinasi,perencanaan", accessLevel:"public", reviewStatus:"none", uploader:"petugas" },
  { categorySlug:"manual-petunjuk-teknis", title:"Petunjuk Teknis Penomoran dan Registrasi Arsip", documentNumber:"JUK.02/0004/PUPR/2025", documentType:"Petunjuk Teknis", documentDate:"2025-11-20", createdAt:"2025-11-21T10:05:00+07:00", division:"Sekretariat", sender:"Kepala Dinas PUPR Provinsi Riau", recipient:"Seluruh Bidang", description:"Panduan penomoran surat dan registrasi arsip.", tags:"juknis,arsip,penomoran", accessLevel:"public", status:"archived", archivedAt:"2026-04-10T09:00:00+07:00", note:"Digantikan juknis baru.", reviewStatus:"approved", uploader:"petugas" },
  { categorySlug:"surat-keputusan-sk", title:"SK Penetapan Panitia Pengadaan Barang dan Jasa", documentNumber:"SK.100/0150/PUPR/2026", documentType:"Surat Keputusan", documentDate:"2026-01-30", createdAt:"2026-01-31T09:40:00+07:00", division:"Sekretariat", sender:"Kepala Dinas PUPR Provinsi Riau", recipient:"Panitia Pengadaan Barang dan Jasa", description:"Penetapan susunan panitia pengadaan barang dan jasa.", tags:"sk,pengadaan,panitia", accessLevel:"public", reviewStatus:"approved", uploader:"admin" },
  { categorySlug:"surat-masuk", title:"Permohonan Data Teknis Jembatan Sungai Siak", documentNumber:"UM.02/0041/PUPR/2026", documentType:"Surat Masuk", documentDate:"2026-02-05", createdAt:"2026-02-06T08:15:00+07:00", division:"Bidang Bina Marga", sender:"Balai Besar Wilayah Sungai", recipient:"Kepala Dinas PUPR Provinsi Riau", description:"Permohonan data teknis dan gambar rencana jembatan Sungai Siak.", tags:"permohonan,teknis,jembatan", accessLevel:"division", status:"archived", archivedAt:"2026-07-02T14:30:00+07:00", note:"Telah ditindaklanjuti.", reviewStatus:"none", uploader:"petugas" },
  { categorySlug:"laporan", title:"Laporan Bulanan Kearsipan Bidang Bina Marga", documentNumber:"LAP/0226/PUPR/2026", documentType:"Laporan", documentDate:"2026-02-27", createdAt:"2026-02-28T15:10:00+07:00", division:"Bidang Bina Marga", sender:"Bidang Bina Marga", recipient:"Sekretariat", description:"Rekapitulasi jumlah dokumen masuk, keluar, dan dokumen teknis selama satu bulan.", tags:"laporan,bulanan,bina-marga", accessLevel:"division", reviewStatus:"none", uploader:"petugas" },
  { categorySlug:"peraturan", title:"Peraturan Teknis Penyimpanan Arsip Inaktif", documentNumber:"PER.03/0008/PUPR/2026", documentType:"Peraturan", documentDate:"2026-03-11", createdAt:"2026-03-12T09:25:00+07:00", division:"Sekretariat", sender:"Kepala Dinas PUPR Provinsi Riau", recipient:"Seluruh Bidang", description:"Ketentuan teknis penyimpanan, pemindahan, dan pemusnahan arsip inaktif.", tags:"peraturan,arsip-inaktif,retensi", accessLevel:"public", reviewStatus:"approved", uploader:"admin" },
  { categorySlug:"surat-keluar", title:"Jawaban Permohonan Data Perencanaan Drainase", documentNumber:"UM.05/0121/PUPR/2026", documentType:"Surat Keluar", documentDate:"2026-02-20", createdAt:"2026-02-21T11:00:00+07:00", division:"Bidang Cipta Karya", sender:"Bidang Cipta Karya", recipient:"Konsultan Perencana Kawasan Permukiman", description:"Penyampaian data perencanaan drainase kawasan permukiman.", tags:"surat-keluar,drainase,cipta-karya", accessLevel:"public", reviewStatus:"none", uploader:"petugas2" },
  { categorySlug:"berita-acara", title:"Berita Acara Serah Terima Pekerjaan Peningkatan Jalan", documentNumber:"BA.07/0012/PUPR/2026", documentType:"Berita Acara", documentDate:"2026-03-30", createdAt:"2026-03-31T16:20:00+07:00", division:"Bidang Bina Marga", sender:"Panitia Pemeriksa Hasil Pekerjaan", recipient:"Penyedia Jasa", description:"Berita acara serah terima pekerjaan peningkatan jalan.", tags:"berita-acara,serah-terima,jalan", accessLevel:"public", reviewStatus:"none", uploader:"petugas" },
  { categorySlug:"surat-keluar", title:"Pengantar Dokumen Kontrak Pekerjaan Jalan", documentNumber:"UM.06/0150/PUPR/2026", documentType:"Surat Keluar", documentDate:"2026-04-02", createdAt:"2026-04-03T08:45:00+07:00", division:"Bidang Bina Marga", sender:"Bidang Bina Marga", recipient:"Bagian Keuangan", description:"Pengantar penyerahan dokumen kontrak pekerjaan jalan.", tags:"surat-keluar,kontrak,keuangan", accessLevel:"division", reviewStatus:"none", uploader:"petugas" },
  { categorySlug:"laporan", title:"Laporan Triwulan I Pelaksanaan Anggaran", documentNumber:"LAP/0410/PUPR/2026", documentType:"Laporan", documentDate:"2026-04-10", createdAt:"2026-04-11T13:35:00+07:00", division:"Sekretariat", sender:"Subbagian Perencanaan dan Keuangan", recipient:"Kepala Dinas PUPR Provinsi Riau", description:"Laporan realisasi pelaksanaan anggaran triwulan I.", tags:"laporan,triwulan,anggaran", accessLevel:"public", status:"archived", archivedAt:"2026-08-01T10:00:00+07:00", note:"Telah dilaporkan.", reviewStatus:"approved", uploader:"petugas2" },
  { categorySlug:"kontrak", title:"Kontrak Preservasi Jalan Ruas Pekanbaru - Bangkinang", documentNumber:"KTR.01/0033/PUPR/2026", documentType:"Kontrak", documentDate:"2026-04-22", createdAt:"2026-04-24T09:10:00+07:00", division:"Bidang Bina Marga", sender:"Dinas PUPR Provinsi Riau", recipient:"Penyedia Jasa", description:"Dokumen kontrak pekerjaan preservasi jalan pada ruas Pekanbaru - Bangkinang.", tags:"kontrak,preservasi,jalan", accessLevel:"division", reviewStatus:"approved", uploader:"petugas" },
  { categorySlug:"surat-masuk", title:"Nota Dinas Usulan Pemeliharaan Gedung Kantor", documentNumber:"UM.04/0089/PUPR/2026", documentType:"Surat Masuk", documentDate:"2026-05-06", createdAt:"2026-05-07T08:30:00+07:00", division:"Sekretariat", sender:"Subbagian Umum dan Kepegawaian", recipient:"Kepala Dinas PUPR Provinsi Riau", description:"Usulan pemeliharaan berkala gedung kantor.", tags:"nota-dinas,pemeliharaan,gedung", accessLevel:"division", status:"archived", archivedAt:"2026-09-05T09:15:00+07:00", note:"Pekerjaan telah dilaksanakan.", reviewStatus:"none", uploader:"petugas" },
  { categorySlug:"manual-petunjuk-teknis", title:"Petunjuk Teknis Pemeliharaan Rutin Jalan", documentNumber:"JUK.03/0019/PUPR/2026", documentType:"Petunjuk Teknis", documentDate:"2026-05-28", createdAt:"2026-05-29T10:50:00+07:00", division:"Bidang Bina Marga", sender:"Bidang Bina Marga", recipient:"UPT Pengelolaan Jalan", description:"Panduan teknis pekerjaan pemeliharaan rutin jalan.", tags:"juknis,pemeliharaan,jalan", accessLevel:"public", reviewStatus:"approved", uploader:"petugas2" },
  { categorySlug:"surat-keluar", title:"Undangan Rapat Evaluasi Progres Pekerjaan", documentNumber:"UM.07/0198/PUPR/2026", documentType:"Surat Keluar", documentDate:"2026-06-11", createdAt:"2026-06-12T09:05:00+07:00", division:"Sekretariat", sender:"Sekretariat", recipient:"Seluruh Pejabat Pembuat Komitmen", description:"Undangan rapat evaluasi progres fisik dan keuangan.", tags:"undangan,evaluasi,progres", accessLevel:"public", reviewStatus:"none", uploader:"petugas" },
  { categorySlug:"berita-acara", title:"Berita Acara Rapat Koordinasi Perencanaan Tahun 2027", documentNumber:"BA.08/0044/PUPR/2026", documentType:"Berita Acara", documentDate:"2026-06-24", createdAt:"2026-06-25T15:45:00+07:00", division:"Sekretariat", sender:"Sekretariat", recipient:"Seluruh Bidang", description:"Hasil kesepakatan rapat koordinasi penyusunan rencana kerja.", tags:"berita-acara,rakor,perencanaan", accessLevel:"public", reviewStatus:"approved", uploader:"petugas" },
  { categorySlug:"surat-keputusan-sk", title:"SK Tim Pengendali Mutu Pekerjaan Preservasi Jalan", documentNumber:"SK.102/0333/PUPR/2026", documentType:"Surat Keputusan", documentDate:"2026-07-14", createdAt:"2026-07-15T09:30:00+07:00", division:"Bidang Bina Marga", sender:"Kepala Dinas PUPR Provinsi Riau", recipient:"Tim Pengendali Mutu", description:"Penetapan tim pengendali mutu untuk mengawasi pekerjaan preservasi jalan.", tags:"sk,pengendalian-mutu,preservasi", accessLevel:"division", reviewStatus:"approved", uploader:"admin" },
  { categorySlug:"laporan", title:"Laporan Progres Fisik Revitalisasi Taman Kota", documentNumber:"LAP/0755/PUPR/2026", documentType:"Laporan", documentDate:"2026-07-25", createdAt:"2026-07-26T14:05:00+07:00", division:"Bidang Cipta Karya", sender:"Bidang Cipta Karya", recipient:"Kepala Dinas PUPR Provinsi Riau", description:"Laporan mingguan progres fisik pekerjaan revitalisasi taman kota.", tags:"laporan,progres,cipta-karya", accessLevel:"division", reviewStatus:"in_review", uploader:"petugas2" },
  { categorySlug:"kontrak", title:"Kontrak Pengawasan Pembangunan Drainase Permukiman", documentNumber:"KTR.02/0057/PUPR/2026", documentType:"Kontrak", documentDate:"2026-08-05", createdAt:"2026-08-07T10:20:00+07:00", division:"Bidang Cipta Karya", sender:"Dinas PUPR Provinsi Riau", recipient:"Konsultan Pengawas", description:"Kontrak jasa pengawasan pembangunan drainase kawasan permukiman.", tags:"kontrak,pengawasan,drainase", accessLevel:"division", reviewStatus:"draft", uploader:"petugas2" },
  { categorySlug:"peraturan", title:"Salinan Peraturan Daerah tentang Rencana Tata Ruang Wilayah", documentNumber:"PER.05/0021/PUPR/2026", documentType:"Peraturan", documentDate:"2026-08-19", createdAt:"2026-08-20T09:15:00+07:00", division:"Bidang Tata Ruang", sender:"Bidang Penataan Ruang", recipient:"Seluruh Bidang", description:"Salinan peraturan daerah mengenai rencana tata ruang wilayah.", tags:"peraturan,rtrw,tata-ruang", accessLevel:"public", status:"archived", archivedAt:"2026-10-01T11:00:00+07:00", note:"Digantikan versi pemutakhiran.", reviewStatus:"approved", uploader:"petugas" },
  { categorySlug:"laporan", title:"Laporan Akhir Pengawasan Normalisasi Sungai", documentNumber:"LAP/0902/PUPR/2026", documentType:"Laporan", documentDate:"2026-09-03", createdAt:"2026-09-04T13:50:00+07:00", division:"Bidang Sumber Daya Air", sender:"Bidang Sumber Daya Air", recipient:"Kepala Dinas PUPR Provinsi Riau", description:"Laporan akhir hasil pengawasan pekerjaan normalisasi sungai.", tags:"laporan,normalisasi,sda", accessLevel:"division", reviewStatus:"in_review", uploader:"petugas" },
  { categorySlug:"berita-acara", title:"Berita Acara Pemeriksaan Kelayakan Bangunan Gedung", documentNumber:"BA.09/0061/PUPR/2026", documentType:"Berita Acara", documentDate:"2026-09-15", createdAt:"2026-09-16T15:25:00+07:00", division:"Bidang Cipta Karya", sender:"Tim Pemeriksa Kelayakan", recipient:"Sekretariat", description:"Hasil pemeriksaan kelayakan fungsi dan keselamatan bangunan gedung.", tags:"berita-acara,kelayakan,gedung", accessLevel:"public", reviewStatus:"approved", uploader:"petugas2" },
  { categorySlug:"surat-keluar", title:"Undangan Penyerahan Dokumen Hasil Pekerjaan", documentNumber:"UM.10/0264/PUPR/2026", documentType:"Surat Keluar", documentDate:"2026-10-06", createdAt:"2026-10-07T08:40:00+07:00", division:"Sekretariat", sender:"Sekretariat", recipient:"Penyedia Jasa", description:"Undangan penyerahan dokumen hasil pekerjaan untuk verifikasi.", tags:"undangan,penyerahan,dokumen", accessLevel:"public", reviewStatus:"none", uploader:"petugas" },
  { categorySlug:"laporan", title:"Laporan Monitoring Arsip Triwulan III", documentNumber:"LAP/1001/PUPR/2026", documentType:"Laporan", documentDate:"2026-10-09", createdAt:"2026-10-10T10:15:00+07:00", division:"Sekretariat", sender:"Subbagian Umum dan Kepegawaian", recipient:"Kepala Dinas PUPR Provinsi Riau", description:"Rekapitulasi pemantauan arsip triwulan III.", tags:"laporan,monitoring,arsip", accessLevel:"public", reviewStatus:"approved", uploader:"petugas" },
  { categorySlug:"surat-masuk", title:"Pemberitahuan Jadwal Audit Kearsipan Internal", documentNumber:"UM.11/0301/PUPR/2026", documentType:"Surat Masuk", documentDate:"2026-10-13", createdAt:"2026-10-13T09:00:00+07:00", division:"Sekretariat", sender:"Inspektorat Provinsi Riau", recipient:"Kepala Dinas PUPR Provinsi Riau", description:"Pemberitahuan jadwal dan lingkup audit kearsipan internal.", tags:"surat-masuk,audit,kearsipan", accessLevel:"division", reviewStatus:"in_review", uploader:"petugas" },
];

async function main(): Promise<void> {
  const adminPassword = requireEnv("SEED_ADMIN_PASSWORD");
  const staffPassword = requireEnv("SEED_STAFF_PASSWORD");
  const viewerPassword = requireEnv("SEED_VIEWER_PASSWORD");
  const adminUsername = requireEnv("SEED_ADMIN_USERNAME").toLowerCase();
  const [adminPasswordHash, staffPasswordHash, viewerPasswordHash] = await Promise.all([hashPassword(adminPassword), hashPassword(staffPassword), hashPassword(viewerPassword)]);

  // Divisions
  const divisionByName = new Map<string, string>();
  for (const name of DIVISIONS) {
    const slug = slugify(name);
    const d = await prisma.division.upsert({ where: { slug }, update: { name, isActive: true }, create: { name, slug, isActive: true } });
    divisionByName.set(name, d.id);
  }
  const sekId = divisionByName.get("Sekretariat")!;
  const bmId = divisionByName.get("Bidang Bina Marga")!;
  const ckId = divisionByName.get("Bidang Cipta Karya")!;

  const admin = await prisma.user.upsert({ where: { username: adminUsername }, update: { name: requireEnv("SEED_ADMIN_NAME"), email: requireEnv("SEED_ADMIN_EMAIL").toLowerCase(), role: ROLES.ADMIN, isActive: true, passwordHash: adminPasswordHash, divisionId: null }, create: { name: requireEnv("SEED_ADMIN_NAME"), username: adminUsername, email: requireEnv("SEED_ADMIN_EMAIL").toLowerCase(), role: ROLES.ADMIN, passwordHash: adminPasswordHash } });
  const petugas = await prisma.user.upsert({ where: { username: "petugas" }, update: { name: "Rahmat Hidayat", email: "rahmat.hidayat@pupr.riau.go.id", role: ROLES.ARCHIVIST, isActive: true, passwordHash: staffPasswordHash, divisionId: bmId }, create: { name: "Rahmat Hidayat", username: "petugas", email: "rahmat.hidayat@pupr.riau.go.id", role: ROLES.ARCHIVIST, passwordHash: staffPasswordHash, divisionId: bmId } });
  const petugas2 = await prisma.user.upsert({ where: { username: "petugas2" }, update: { name: "Sari Wulandari", email: "sari.wulandari@pupr.riau.go.id", role: ROLES.ARCHIVIST, isActive: true, passwordHash: staffPasswordHash, divisionId: ckId }, create: { name: "Sari Wulandari", username: "petugas2", email: "sari.wulandari@pupr.riau.go.id", role: ROLES.ARCHIVIST, passwordHash: staffPasswordHash, divisionId: ckId } });
  const pimpinan = await prisma.user.upsert({ where: { username: "pimpinan" }, update: { name: "Bambang Sutrisno", email: "bambang.sutrisno@pupr.riau.go.id", role: ROLES.VIEWER, isActive: true, passwordHash: viewerPasswordHash, divisionId: null }, create: { name: "Bambang Sutrisno", username: "pimpinan", email: "bambang.sutrisno@pupr.riau.go.id", role: ROLES.VIEWER, passwordHash: viewerPasswordHash } });
  const uploaders = { admin, petugas, petugas2 } as const;

  for (const name of CATEGORY_NAMES) {
    await prisma.category.upsert({ where: { slug: slugify(name) }, update: { name, isActive: true, description: `Kategori arsip: ${name}.` }, create: { name, slug: slugify(name), description: `Kategori arsip: ${name}.`, createdById: admin.id } });
  }

  // clean legacy demo docs
  const legacyDocs = await prisma.document.findMany({ where: { OR: [{ documentNumber: { contains: "PUPR-DEMO" } }, { title: { startsWith: "DEMO - " } }] }, select: { id: true, storagePath: true } });
  for (const legacy of legacyDocs) { await rm(path.join(storageRootPath(), legacy.storagePath), { force: true }).catch(() => undefined); }
  if (legacyDocs.length > 0) await prisma.document.deleteMany({ where: { id: { in: legacyDocs.map((i) => i.id) } } });

  for (const demo of DOCUMENTS) {
    const category = await prisma.category.findUnique({ where: { slug: demo.categorySlug } });
    if (!category) continue;
    const divisionId = divisionByName.get(demo.division) ?? sekId;
    const documentDate = new Date(`${demo.documentDate}T00:00:00+07:00`);
    const createdAt = new Date(demo.createdAt);
    const archivedAt = demo.archivedAt ? new Date(demo.archivedAt) : null;
    const buffer = documentPdf({ title: demo.title, documentNumber: demo.documentNumber, dateText: formatDateID(documentDate), divisionName: demo.division });
    const storedFileName = `${slugify(demo.documentNumber)}.pdf`;
    const relativePath = `arsip/${storedFileName}`;
    const absolutePath = path.join(storageRootPath(), relativePath);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, buffer);

    const uploader = uploaders[demo.uploader];
    const baseData = {
      title: demo.title, documentNumber: demo.documentNumber, categoryId: category.id, documentType: demo.documentType,
      documentDate, receivedDate: demo.categorySlug === "surat-masuk" ? documentDate : null, divisionId,
      sender: demo.sender, recipient: demo.recipient, description: demo.description, tags: demo.tags, note: demo.note ?? null,
      accessLevel: demo.accessLevel, reviewStatus: demo.reviewStatus,
      originalFileName: `${demo.documentNumber}.pdf`, storedFileName, storagePath: relativePath, mimeType: "application/pdf", fileSize: buffer.byteLength,
      status: demo.status ?? "active", archivedAt, archivedById: demo.status === "archived" ? admin.id : null, createdAt,
    };

    const existing = await prisma.document.findFirst({ where: { documentNumber: demo.documentNumber }, select: { id: true } });
    let docId: string;
    if (existing) {
      await prisma.document.update({ where: { id: existing.id }, data: baseData });
      docId = existing.id;
    } else {
      const created = await prisma.document.create({ data: { ...baseData, uploadedById: uploader.id }, select: { id: true } });
      docId = created.id;
    }

    // ensure v1 exists
    const v1 = await prisma.documentVersion.findFirst({ where: { documentId: docId, versionNumber: 1 }, select: { id: true } });
    if (!v1) {
      await prisma.documentVersion.create({ data: { documentId: docId, versionNumber: 1, title: baseData.title, documentNumber: baseData.documentNumber, categoryId: baseData.categoryId, documentType: baseData.documentType, documentDate: baseData.documentDate, receivedDate: baseData.receivedDate, divisionId: baseData.divisionId, sender: baseData.sender, recipient: baseData.recipient, description: baseData.description, tags: baseData.tags, note: baseData.note, accessLevel: baseData.accessLevel, originalFileName: baseData.originalFileName, storedFileName: baseData.storedFileName, storagePath: baseData.storagePath, mimeType: baseData.mimeType, fileSize: baseData.fileSize, changeNote: "Versi awal (unggah).", createdById: uploader.id, createdAt } });
    }

    // review comments for in_review/approved/rejected demos
    const commentCount = await prisma.reviewComment.count({ where: { documentId: docId } });
    if (commentCount === 0 && demo.reviewStatus !== "none" && demo.reviewStatus !== "draft") {
      await prisma.reviewComment.create({ data: { documentId: docId, authorId: uploader.id, action: "submit", body: "Diajukan untuk review pimpinan.", createdAt } });
      if (demo.reviewStatus === "approved") {
        await prisma.reviewComment.create({ data: { documentId: docId, authorId: pimpinan.id, action: "approve", body: "Disetujui.", createdAt: new Date(createdAt.getTime() + 3600000) } });
      } else if (demo.reviewStatus === "rejected") {
        await prisma.reviewComment.create({ data: { documentId: docId, authorId: pimpinan.id, action: "reject", body: "Perlu dilengkapi.", createdAt: new Date(createdAt.getTime() + 3600000) } });
      } else if (demo.reviewStatus === "changes_requested") {
        await prisma.reviewComment.create({ data: { documentId: docId, authorId: pimpinan.id, action: "request_changes", body: "Mohon perbaiki bagian ringkasan.", createdAt: new Date(createdAt.getTime() + 3600000) } });
      }
    }
  }

  const [userCount, categoryCount, documentCount, divisionCount] = await Promise.all([prisma.user.count(), prisma.category.count(), prisma.document.count(), prisma.division.count()]);
  console.log("[seed] selesai:", { users: userCount, categories: categoryCount, documents: documentCount, divisions: divisionCount, accounts: [admin.username, petugas.username, petugas2.username, pimpinan.username] });
}

main().then(() => prisma.$disconnect()).catch(async (e) => { console.error("[seed] gagal:", e); await prisma.$disconnect(); process.exit(1); });
