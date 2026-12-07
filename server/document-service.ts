import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { serviceError, serviceOk, type ServiceResult } from "@/lib/service-result";
import { parseDateInput } from "@/lib/validation/common";
import type { DocumentFilterInput, DocumentMetadataInput } from "@/lib/validation/document";
import type { ValidatedFile } from "@/lib/storage";
import { deletePrivateFile, savePrivateFile } from "@/lib/storage";
import { DEFAULT_PAGE_SIZE } from "@/lib/config";

export type DocumentListItem = {
  id: string;
  title: string;
  documentNumber: string | null;
  categoryName: string;
  unitName: string | null;
  documentDate: Date | null;
  createdAt: Date;
  status: string;
  accessLevel: string;
  uploaderName: string;
};

export type DocumentListResult = {
  items: DocumentListItem[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
};

const DOCUMENT_SELECT = {
  id: true,
  title: true,
  documentNumber: true,
  unitName: true,
  documentDate: true,
  createdAt: true,
  status: true,
  accessLevel: true,
  category: { select: { name: true } },
  uploadedBy: { select: { name: true } },
} satisfies Prisma.DocumentSelect;

/**
 * Menyusun kondisi tanggal. Tanggal dokumen dipakai bila ada; jika tidak,
 * jatuh ke `createdAt` agar dokumen tanpa tanggal tetap dapat difilter
 * (perilaku ini dicatat di docs/decisions.md).
 */
function buildDateCondition(
  filter: DocumentFilterInput,
): Prisma.DocumentWhereInput | null {
  let start: Date | null = null;
  let endExclusive: Date | null = null;

  if (filter.year) {
    const year = Number(filter.year);
    start = new Date(Date.UTC(year, 0, 1));
    endExclusive = new Date(Date.UTC(year + 1, 0, 1));
  }

  const from = filter.dateFrom ? parseDateInput(filter.dateFrom) : null;
  if (from && (!start || from > start)) start = from;

  const to = filter.dateTo ? parseDateInput(filter.dateTo) : null;
  if (to) {
    const toEnd = new Date(to.getTime() + 24 * 60 * 60 * 1000);
    if (!endExclusive || toEnd < endExclusive) endExclusive = toEnd;
  }

  if (!start && !endExclusive) return null;

  const range: Prisma.DateTimeFilter = {};
  if (start) range.gte = start;
  if (endExclusive) range.lt = endExclusive;

  return {
    OR: [{ documentDate: range }, { documentDate: null, createdAt: range }],
  };
}

export function buildDocumentWhere(
  filter: DocumentFilterInput,
): Prisma.DocumentWhereInput {
  const and: Prisma.DocumentWhereInput[] = [{ deletedAt: null }];

  if (filter.status !== "all") {
    and.push({ status: filter.status });
  }

  if (filter.categoryId) {
    and.push({ categoryId: filter.categoryId });
  }

  if (filter.unitName) {
    and.push({ unitName: { equals: filter.unitName } });
  }

  const q = filter.q.trim();
  if (q) {
    and.push({
      OR: [
        { title: { contains: q } },
        { documentNumber: { contains: q } },
        { description: { contains: q } },
        { sender: { contains: q } },
        { recipient: { contains: q } },
        { tags: { contains: q } },
        { unitName: { contains: q } },
        { category: { is: { name: { contains: q } } } },
      ],
    });
  }

  const dateCondition = buildDateCondition(filter);
  if (dateCondition) and.push(dateCondition);

  return { AND: and };
}

export async function listDocuments(
  filter: DocumentFilterInput,
): Promise<DocumentListResult> {
  const where = buildDocumentWhere(filter);
  const page = Math.max(1, filter.page);
  const perPage = filter.perPage || DEFAULT_PAGE_SIZE;

  const [total, rows] = await Promise.all([
    prisma.document.count({ where }),
    prisma.document.findMany({
      where,
      orderBy: { [filter.sort]: filter.order },
      skip: (page - 1) * perPage,
      take: perPage,
      select: DOCUMENT_SELECT,
    }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / perPage));

  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      documentNumber: row.documentNumber,
      categoryName: row.category.name,
      unitName: row.unitName,
      documentDate: row.documentDate,
      createdAt: row.createdAt,
      status: row.status,
      accessLevel: row.accessLevel,
      uploaderName: row.uploadedBy.name,
    })),
    total,
    page,
    perPage,
    pageCount,
  };
}

export async function getDocumentDetail(id: string) {
  return prisma.document.findFirst({
    where: { id, deletedAt: null },
    include: {
      category: { select: { id: true, name: true, isActive: true } },
      uploadedBy: { select: { id: true, name: true, username: true } },
      archivedBy: { select: { id: true, name: true } },
    },
  });
}

export type DocumentDetail = NonNullable<
  Awaited<ReturnType<typeof getDocumentDetail>>
>;

/** Nama unit yang muncul pada data, untuk pilihan filter (bukan master data). */
export async function listDocumentUnits(): Promise<string[]> {
  const rows = await prisma.document.findMany({
    where: { deletedAt: null, unitName: { not: null } },
    distinct: ["unitName"],
    select: { unitName: true },
    orderBy: { unitName: "asc" },
  });
  return rows
    .map((row) => row.unitName)
    .filter((value): value is string => Boolean(value && value.trim()));
}

/**
 * Daftar tahun yang tersedia untuk filter. Dihitung dari tanggal dokumen dan
 * tanggal unggah. Untuk kumpulan data besar, sebaiknya diganti agregasi SQL;
 * MVP memakai jumlah dokumen yang wajar (lihat docs/decisions.md).
 */
export async function listDocumentYears(): Promise<number[]> {
  const rows = await prisma.document.findMany({
    where: { deletedAt: null },
    select: { documentDate: true, createdAt: true },
  });
  const years = new Set<number>();
  for (const row of rows) {
    if (row.documentDate) years.add(row.documentDate.getUTCFullYear());
    years.add(row.createdAt.getFullYear());
  }
  return [...years].sort((a, b) => b - a);
}

function metadataToData(input: DocumentMetadataInput) {
  return {
    title: input.title,
    documentNumber: input.documentNumber || null,
    categoryId: input.categoryId,
    documentType: input.documentType || null,
    documentDate: input.documentDate ? parseDateInput(input.documentDate) : null,
    receivedDate: input.receivedDate ? parseDateInput(input.receivedDate) : null,
    unitName: input.unitName || null,
    sender: input.sender || null,
    recipient: input.recipient || null,
    description: input.description || null,
    tags: input.tags || null,
    note: input.note || null,
    accessLevel: input.accessLevel,
  };
}

async function assertCategoryUsable(
  categoryId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { isActive: true },
  });
  if (!category) return { ok: false, message: "Kategori tidak ditemukan." };
  if (!category.isActive) {
    return { ok: false, message: "Kategori tidak aktif sehingga tidak dapat dipilih." };
  }
  return { ok: true };
}

export async function createDocument(input: {
  metadata: DocumentMetadataInput;
  file: ValidatedFile;
  actorId: string;
}): Promise<ServiceResult<{ id: string; title: string }>> {
  const categoryCheck = await assertCategoryUsable(input.metadata.categoryId);
  if (!categoryCheck.ok) {
    return serviceError(categoryCheck.message, {
      fieldErrors: { categoryId: categoryCheck.message },
    });
  }

  const stored = await savePrivateFile(input.file.buffer, input.file.extension);

  try {
    const document = await prisma.document.create({
      data: {
        ...metadataToData(input.metadata),
        originalFileName: input.file.originalFileName,
        storedFileName: stored.storedFileName,
        storagePath: stored.storagePath,
        mimeType: input.file.mimeType,
        fileSize: input.file.size,
        uploadedById: input.actorId,
      },
      select: { id: true, title: true },
    });
    return serviceOk(document);
  } catch (error) {
    // Jangan tinggalkan berkas yatim bila penyimpanan metadata gagal.
    await deletePrivateFile(stored.storagePath);
    throw error;
  }
}

export async function updateDocumentMetadata(input: {
  id: string;
  metadata: DocumentMetadataInput;
}): Promise<ServiceResult<{ id: string; title: string }>> {
  const existing = await prisma.document.findFirst({
    where: { id: input.id, deletedAt: null },
    select: { id: true, categoryId: true },
  });
  if (!existing) {
    return serviceError("Dokumen tidak ditemukan.", { code: "NOT_FOUND" });
  }

  // Kategori nonaktif tetap boleh dipertahankan, tetapi tidak boleh dipilih baru.
  if (input.metadata.categoryId !== existing.categoryId) {
    const categoryCheck = await assertCategoryUsable(input.metadata.categoryId);
    if (!categoryCheck.ok) {
      return serviceError(categoryCheck.message, {
        fieldErrors: { categoryId: categoryCheck.message },
      });
    }
  }

  const document = await prisma.document.update({
    where: { id: input.id },
    data: metadataToData(input.metadata),
    select: { id: true, title: true },
  });
  return serviceOk(document);
}

export async function replaceDocumentFile(input: {
  id: string;
  file: ValidatedFile;
}): Promise<
  ServiceResult<{ id: string; previousFileName: string; previousFileSize: number }>
> {
  const existing = await prisma.document.findFirst({
    where: { id: input.id, deletedAt: null },
    select: { id: true, storagePath: true, originalFileName: true, fileSize: true },
  });
  if (!existing) {
    return serviceError("Dokumen tidak ditemukan.", { code: "NOT_FOUND" });
  }

  const stored = await savePrivateFile(input.file.buffer, input.file.extension);

  try {
    await prisma.document.update({
      where: { id: input.id },
      data: {
        originalFileName: input.file.originalFileName,
        storedFileName: stored.storedFileName,
        storagePath: stored.storagePath,
        mimeType: input.file.mimeType,
        fileSize: input.file.size,
      },
    });
  } catch (error) {
    await deletePrivateFile(stored.storagePath);
    throw error;
  }

  // Hapus berkas lama setelah metadata berhasil diperbarui.
  await deletePrivateFile(existing.storagePath);

  return serviceOk({
    id: input.id,
    previousFileName: existing.originalFileName,
    previousFileSize: existing.fileSize,
  });
}

export async function archiveDocument(input: {
  id: string;
  actorId: string;
}): Promise<ServiceResult<{ id: string; title: string }>> {
  const existing = await prisma.document.findFirst({
    where: { id: input.id, deletedAt: null },
    select: { id: true, title: true, status: true },
  });
  if (!existing) {
    return serviceError("Dokumen tidak ditemukan.", { code: "NOT_FOUND" });
  }
  if (existing.status === "archived") {
    return serviceError("Dokumen sudah diarsipkan.", { code: "CONFLICT" });
  }

  await prisma.document.update({
    where: { id: input.id },
    data: {
      status: "archived",
      archivedAt: new Date(),
      archivedById: input.actorId,
    },
  });
  return serviceOk({ id: existing.id, title: existing.title });
}

export async function restoreDocument(input: {
  id: string;
}): Promise<ServiceResult<{ id: string; title: string }>> {
  const existing = await prisma.document.findFirst({
    where: { id: input.id, deletedAt: null },
    select: { id: true, title: true, status: true },
  });
  if (!existing) {
    return serviceError("Dokumen tidak ditemukan.", { code: "NOT_FOUND" });
  }
  if (existing.status === "active") {
    return serviceError("Dokumen sudah berstatus aktif.", { code: "CONFLICT" });
  }

  await prisma.document.update({
    where: { id: input.id },
    data: { status: "active", archivedAt: null, archivedById: null },
  });
  return serviceOk({ id: existing.id, title: existing.title });
}

/** Ringkasan untuk dashboard (prd.md §4.2), seluruhnya dari database. */
export type DashboardSummary = {
  totalActive: number;
  totalArchived: number;
  addedThisMonth: number;
  activeCategories: number;
  activeUsers: number;
  monthlyTrend: { label: string; count: number }[];
  categoryDistribution: { name: string; count: number }[];
  recentDocuments: DocumentListItem[];
};

function monthLabel(date: Date): string {
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${months[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const trendStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    totalActive,
    totalArchived,
    addedThisMonth,
    activeCategories,
    activeUsers,
    recentRows,
    trendRows,
    grouped,
  ] = await Promise.all([
    prisma.document.count({ where: { status: "active", deletedAt: null } }),
    prisma.document.count({ where: { status: "archived", deletedAt: null } }),
    prisma.document.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: true } }),
    prisma.document.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: DOCUMENT_SELECT,
    }),
    prisma.document.findMany({
      where: { createdAt: { gte: trendStart } },
      select: { createdAt: true },
    }),
    prisma.document.groupBy({
      by: ["categoryId"],
      where: { deletedAt: null, status: "active" },
      _count: { _all: true },
    }),
  ]);

  const monthlyTrend: { label: string; count: number }[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthlyTrend.push({ label: monthLabel(date), count: 0 });
  }
  for (const row of trendRows) {
    const label = monthLabel(row.createdAt);
    const bucket = monthlyTrend.find((month) => month.label === label);
    if (bucket) bucket.count += 1;
  }

  const sortedGroups = [...grouped]
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, 6);
  const categoryNames = sortedGroups.length
    ? await prisma.category.findMany({
        where: { id: { in: sortedGroups.map((group) => group.categoryId) } },
        select: { id: true, name: true },
      })
    : [];
  const nameById = new Map(categoryNames.map((category) => [category.id, category.name]));
  const categoryDistribution = sortedGroups.map((group) => ({
    name: nameById.get(group.categoryId) ?? "Tanpa kategori",
    count: group._count._all,
  }));

  return {
    totalActive,
    totalArchived,
    addedThisMonth,
    activeCategories,
    activeUsers,
    monthlyTrend,
    categoryDistribution,
    recentDocuments: recentRows.map((row) => ({
      id: row.id,
      title: row.title,
      documentNumber: row.documentNumber,
      categoryName: row.category.name,
      unitName: row.unitName,
      documentDate: row.documentDate,
      createdAt: row.createdAt,
      status: row.status,
      accessLevel: row.accessLevel,
      uploaderName: row.uploadedBy.name,
    })),
  };
}
