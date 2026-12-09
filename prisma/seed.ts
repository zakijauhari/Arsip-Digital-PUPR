/**
 * Seed reset/testing ArsipDigital-PUPR.
 * DATA SINTETIS - untuk testing saja, aman dihapus.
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

function pdfEscape(value: string): string { return value.replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, " "); }
function documentPdf(meta: { title: string; documentNumber: string; dateText: string; divisionName: string; owner: string }): Buffer {
  const lines = [
    { text: "DINAS PEKERJAAN UMUM DAN PENATAAN RUANG", size: 12, bold: true, gap: 16 },
    { text: "PROVINSI RIAU", size: 12, bold: true, gap: 34 },
    { text: meta.title, size: 13, bold: true, gap: 22 },
    { text: `Nomor: ${meta.documentNumber}`, size: 11, gap: 16 },
    { text: `Tanggal: ${meta.dateText}`, size: 11, gap: 16 },
    { text: `Divisi: ${meta.divisionName}`, size: 11, gap: 16 },
    { text: `Pengunggah: ${meta.owner}`, size: 11, gap: 34 },
    { text: "Berkas dummy untuk pengujian sistem ArsipDigital-PUPR.", size: 10, gap: 15 },
    { text: "Data ini bersifat sintetis dan dapat dihapus kapan saja.", size: 10, gap: 15 },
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

const DIVISIONS = [
  { name: "Sekretariat", slug: "sekretariat" },
  { name: "Bidang Bina Marga", slug: "bidang-bina-marga" },
  { name: "Bidang Sumber Daya Air", slug: "bidang-sumber-daya-air" },
  { name: "Bidang Cipta Karya", slug: "bidang-cipta-karya" },
  { name: "Bidang Tata Ruang", slug: "bidang-tata-ruang" },
] as const;

const CATEGORY_NAMES = ["Surat Masuk","Surat Keluar","Laporan","Kontrak","Berita Acara","Manual / Petunjuk Teknis"];

type DocSeed = {
  title: string; documentNumber: string; documentType: string; documentDate: string; createdAt: string;
  sender: string; recipient: string; description: string; tags: string; categoryName: string;
  accessLevel: "public" | "division"; reviewStatus: "none" | "draft" | "in_review" | "approved";
  status?: "active" | "archived";
};

function docsForPetugas(n: 1|2|3, divisionName: string): DocSeed[] {
  const prefix = ["BM","SDA","CK"][n-1];
  const names = [
    ["Laporan Kegiatan Harian " + divisionName, "Laporan"],
    ["Surat Permohonan Data " + divisionName, "Surat Masuk"],
    ["Draft Kontrak Pekerjaan " + divisionName, "Kontrak"],
    ["Berita Acara Pemeriksaan " + divisionName, "Berita Acara"],
  ] as const;
  const categories = ["Laporan","Surat Masuk","Kontrak","Berita Acara"];
  const statuses: DocSeed["reviewStatus"][] = ["approved", "in_review", "draft", "none"];
  const access: DocSeed["accessLevel"][] = ["public", "division", "division", "public"];
  return names.map((item, i) => ({
    title: item[0],
    documentNumber: `TEST/${prefix}/00${i+1}/PUPR/2026`,
    documentType: item[1],
    documentDate: `2026-0${n+2}-0${i+1}`,
    createdAt: `2026-0${n+2}-0${i+1}T08:0${i}:00+07:00`,
    sender: divisionName,
    recipient: "Sekretariat PUPR",
    description: `Dokumen dummy testing milik petugas${n} (${divisionName}).`,
    tags: `testing,petugas${n},dummy`,
    categoryName: categories[i],
    accessLevel: access[i],
    reviewStatus: statuses[i],
  }));
}

async function clearAll() {
  // delete files
  const docs = await prisma.document.findMany({ select: { storagePath: true } });
  for (const d of docs) { await rm(path.join(storageRootPath(), d.storagePath), { force: true }).catch(() => undefined); }
  // also clear arsip folder leftovers
  await rm(path.join(storageRootPath(), "arsip"), { recursive: true, force: true }).catch(() => undefined);
  await prisma.reviewComment.deleteMany({});
  await prisma.documentVersion.deleteMany({});
  await prisma.activityLog.deleteMany({});
  await prisma.document.deleteMany({});
  await prisma.category.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.division.deleteMany({});
}

async function main(): Promise<void> {
  console.log("[seed] reset data testing...");
  await clearAll();

  // divisions
  const divMap = new Map<string, string>();
  for (const d of DIVISIONS) {
    const created = await prisma.division.create({ data: { name: d.name, slug: d.slug, isActive: true } });
    divMap.set(d.name, created.id);
  }
  const binaMargaId = divMap.get("Bidang Bina Marga")!;
  const sdaId = divMap.get("Bidang Sumber Daya Air")!;
  const ciptaKaryaId = divMap.get("Bidang Cipta Karya")!;

  // users (password = username)
  const [adminHash, pimpinanHash, p1Hash, p2Hash, p3Hash] = await Promise.all([
    hashPassword("admin"), hashPassword("pimpinan"), hashPassword("petugas1"), hashPassword("petugas2"), hashPassword("petugas3")
  ]);

  const admin = await prisma.user.create({ data: { name: "Administrator", username: "admin", email: "admin@pupr.riau.go.id", role: ROLES.ADMIN, isActive: true, passwordHash: adminHash, divisionId: null } });
  const pimpinan = await prisma.user.create({ data: { name: "Pimpinan", username: "pimpinan", email: "pimpinan@pupr.riau.go.id", role: ROLES.VIEWER, isActive: true, passwordHash: pimpinanHash, divisionId: null } });
  const petugas1 = await prisma.user.create({ data: { name: "Petugas Bina Marga", username: "petugas1", email: "petugas1@pupr.riau.go.id", role: ROLES.ARCHIVIST, isActive: true, passwordHash: p1Hash, divisionId: binaMargaId } });
  const petugas2 = await prisma.user.create({ data: { name: "Petugas SDA", username: "petugas2", email: "petugas2@pupr.riau.go.id", role: ROLES.ARCHIVIST, isActive: true, passwordHash: p2Hash, divisionId: sdaId } });
  const petugas3 = await prisma.user.create({ data: { name: "Petugas Cipta Karya", username: "petugas3", email: "petugas3@pupr.riau.go.id", role: ROLES.ARCHIVIST, isActive: true, passwordHash: p3Hash, divisionId: ciptaKaryaId } });

  // categories
  const catMap = new Map<string, string>();
  for (const name of CATEGORY_NAMES) {
    const cat = await prisma.category.create({ data: { name, slug: slugify(name), description: `Kategori arsip: ${name}.`, isActive: true, createdById: admin.id } });
    catMap.set(name, cat.id);
  }

  const petugasList = [
    { user: petugas1, divisionName: "Bidang Bina Marga", divisionId: binaMargaId, n: 1 as const },
    { user: petugas2, divisionName: "Bidang Sumber Daya Air", divisionId: sdaId, n: 2 as const },
    { user: petugas3, divisionName: "Bidang Cipta Karya", divisionId: ciptaKaryaId, n: 3 as const },
  ];

  for (const p of petugasList) {
    const docs = docsForPetugas(p.n, p.divisionName);
    for (const demo of docs) {
      const categoryId = catMap.get(demo.categoryName);
      if (!categoryId) continue;
      const documentDate = new Date(`${demo.documentDate}T00:00:00+07:00`);
      const createdAt = new Date(demo.createdAt);
      const buffer = documentPdf({ title: demo.title, documentNumber: demo.documentNumber, dateText: formatDateID(documentDate), divisionName: p.divisionName, owner: p.user.name });
      const storedFileName = `${slugify(demo.documentNumber)}.pdf`;
      const relativePath = `arsip/${storedFileName}`;
      const absolutePath = path.join(storageRootPath(), relativePath);
      await mkdir(path.dirname(absolutePath), { recursive: true });
      await writeFile(absolutePath, buffer);

      const doc = await prisma.document.create({
        data: {
          title: demo.title, documentNumber: demo.documentNumber, categoryId, documentType: demo.documentType,
          documentDate, receivedDate: demo.categoryName === "Surat Masuk" ? documentDate : null, divisionId: p.divisionId,
          sender: demo.sender, recipient: demo.recipient, description: demo.description, tags: demo.tags,
          accessLevel: demo.accessLevel, reviewStatus: demo.reviewStatus,
          originalFileName: `${demo.documentNumber}.pdf`, storedFileName, storagePath: relativePath, mimeType: "application/pdf", fileSize: buffer.byteLength,
          status: demo.status ?? "active", createdAt, uploadedById: p.user.id,
        },
        select: { id: true },
      });

      await prisma.documentVersion.create({ data: {
        documentId: doc.id, versionNumber: 1, title: demo.title, documentNumber: demo.documentNumber, categoryId,
        documentType: demo.documentType, documentDate, receivedDate: demo.categoryName === "Surat Masuk" ? documentDate : null, divisionId: p.divisionId,
        sender: demo.sender, recipient: demo.recipient, description: demo.description, tags: demo.tags, note: null,
        accessLevel: demo.accessLevel, originalFileName: `${demo.documentNumber}.pdf`, storedFileName, storagePath: relativePath,
        mimeType: "application/pdf", fileSize: buffer.byteLength, changeNote: "Versi awal (unggah).", createdById: p.user.id, createdAt,
      }});

      if (demo.reviewStatus === "in_review" || demo.reviewStatus === "approved") {
        await prisma.reviewComment.create({ data: { documentId: doc.id, authorId: p.user.id, action: "submit", body: "Diajukan untuk review pimpinan.", createdAt } });
      }
      if (demo.reviewStatus === "approved") {
        await prisma.reviewComment.create({ data: { documentId: doc.id, authorId: pimpinan.id, action: "approve", body: "Disetujui.", createdAt: new Date(createdAt.getTime() + 3600000) } });
      }
    }
  }

  const [userCount, categoryCount, documentCount, divisionCount] = await Promise.all([
    prisma.user.count(), prisma.category.count(), prisma.document.count(), prisma.division.count()
  ]);
  console.log("[seed] selesai:", { users: userCount, categories: categoryCount, documents: documentCount, divisions: divisionCount });
  console.log("[seed] akun (password = username):");
  console.log(" - admin / admin (Administrator)");
  console.log(" - pimpinan / pimpinan (Pimpinan/Viewer)");
  console.log(" - petugas1 / petugas1 (Petugas, Bidang Bina Marga)");
  console.log(" - petugas2 / petugas2 (Petugas, Bidang Sumber Daya Air)");
  console.log(" - petugas3 / petugas3 (Petugas, Bidang Cipta Karya)");
}

main().then(() => prisma.$disconnect()).catch(async (e) => { console.error("[seed] gagal:", e); await prisma.$disconnect(); process.exit(1); });
