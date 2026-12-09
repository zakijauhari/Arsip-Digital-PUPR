import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { serviceError, serviceOk, type ServiceResult } from "@/lib/service-result";
import { parseDateInput } from "@/lib/validation/common";
import type { DocumentFilterInput, DocumentMetadataInput } from "@/lib/validation/document";
import type { ValidatedFile } from "@/lib/storage";
import { deletePrivateFile, savePrivateFile } from "@/lib/storage";
import { DEFAULT_PAGE_SIZE } from "@/lib/config";
import { ROLES, type Role } from "@/lib/roles";

export type Actor = { id: string; role: Role; divisionId: string | null };

export type DocumentListItem = {
  id: string;
  title: string;
  documentNumber: string | null;
  categoryName: string;
  divisionName: string | null;
  divisionId: string | null;
  documentDate: Date | null;
  createdAt: Date;
  status: string;
  accessLevel: string;
  reviewStatus: string;
  uploaderName: string;
  uploadedById: string;
};

export type DocumentListResult = { items: DocumentListItem[]; total: number; page: number; perPage: number; pageCount: number };

const DOCUMENT_SELECT = {
  id: true, title: true, documentNumber: true, divisionId: true, documentDate: true, createdAt: true,
  status: true, accessLevel: true, reviewStatus: true, uploadedById: true,
  category: { select: { name: true } },
  division: { select: { name: true } },
  uploadedBy: { select: { name: true } },
} satisfies Prisma.DocumentSelect;

export function visibleWhere(actor: Actor): Prisma.DocumentWhereInput {
  if (actor.role === ROLES.ADMIN || actor.role === ROLES.VIEWER) return {};
  // petugas: publik, divisinya sendiri, atau dokumen yang ia unggah
  const ors: Prisma.DocumentWhereInput[] = [{ accessLevel: "public" }, { uploadedById: actor.id }];
  if (actor.divisionId) ors.push({ divisionId: actor.divisionId });
  return { OR: ors };
}

export function canManageDocument(actor: Actor, doc: { divisionId: string | null }): boolean {
  if (actor.role === ROLES.ADMIN) return true;
  return actor.role === ROLES.ARCHIVIST && !!actor.divisionId && actor.divisionId === doc.divisionId;
}

function buildDateCondition(filter: DocumentFilterInput): Prisma.DocumentWhereInput | null {
  let start: Date | null = null;
  let endExclusive: Date | null = null;
  if (filter.year) { const y = Number(filter.year); start = new Date(Date.UTC(y, 0, 1)); endExclusive = new Date(Date.UTC(y + 1, 0, 1)); }
  const from = filter.dateFrom ? parseDateInput(filter.dateFrom) : null;
  if (from && (!start || from > start)) start = from;
  const to = filter.dateTo ? parseDateInput(filter.dateTo) : null;
  if (to) { const toEnd = new Date(to.getTime() + 86400000); if (!endExclusive || toEnd < endExclusive) endExclusive = toEnd; }
  if (!start && !endExclusive) return null;
  const range: Prisma.DateTimeFilter = {};
  if (start) range.gte = start; if (endExclusive) range.lt = endExclusive;
  return { OR: [{ documentDate: range }, { documentDate: null, createdAt: range }] };
}

export function buildDocumentWhere(filter: DocumentFilterInput, actor?: Actor): Prisma.DocumentWhereInput {
  const and: Prisma.DocumentWhereInput[] = [{ deletedAt: null }];
  if (actor) and.push(visibleWhere(actor));
  if (filter.status !== "all") and.push({ status: filter.status });
  if (filter.reviewStatus !== "all") and.push({ reviewStatus: filter.reviewStatus });
  if (filter.categoryId) and.push({ categoryId: filter.categoryId });
  if (filter.divisionId) and.push({ divisionId: filter.divisionId });
  if (actor && filter.scope === "mine") and.push({ uploadedById: actor.id });
  if (actor && filter.scope === "division") and.push({ divisionId: actor.divisionId ?? "__none__" });
  const q = filter.q.trim();
  if (q) {
    and.push({ OR: [
      { title: { contains: q } }, { documentNumber: { contains: q } }, { description: { contains: q } },
      { sender: { contains: q } }, { recipient: { contains: q } }, { tags: { contains: q } },
      { category: { is: { name: { contains: q } } } }, { division: { is: { name: { contains: q } } } },
    ]});
  }
  const dateCondition = buildDateCondition(filter);
  if (dateCondition) and.push(dateCondition);
  return { AND: and };
}

export async function listDocuments(filter: DocumentFilterInput, actor: Actor): Promise<DocumentListResult> {
  const where = buildDocumentWhere(filter, actor);
  const page = Math.max(1, filter.page);
  const perPage = filter.perPage || DEFAULT_PAGE_SIZE;
  const [total, rows] = await Promise.all([
    prisma.document.count({ where }),
    prisma.document.findMany({ where, orderBy: { [filter.sort]: filter.order }, skip: (page - 1) * perPage, take: perPage, select: DOCUMENT_SELECT }),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id, title: row.title, documentNumber: row.documentNumber, categoryName: row.category.name,
      divisionName: row.division?.name ?? null, divisionId: row.divisionId, documentDate: row.documentDate, createdAt: row.createdAt,
      status: row.status, accessLevel: row.accessLevel, reviewStatus: row.reviewStatus, uploaderName: row.uploadedBy.name, uploadedById: row.uploadedById,
    })),
    total, page, perPage, pageCount: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getDocumentDetail(id: string, actor: Actor) {
  const doc = await prisma.document.findFirst({
    where: { id, deletedAt: null },
    include: {
      category: { select: { id: true, name: true, isActive: true } },
      division: { select: { id: true, name: true } },
      uploadedBy: { select: { id: true, name: true, username: true } },
      archivedBy: { select: { id: true, name: true } },
      versions: { orderBy: { versionNumber: "desc" }, include: { createdBy: { select: { name: true } } } },
      comments: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true, role: true } } } },
    },
  });
  if (!doc) return null;
  // visibility check
  const visible = actor.role === ROLES.ADMIN || actor.role === ROLES.VIEWER || doc.accessLevel === "public" || doc.uploadedById === actor.id || (!!actor.divisionId && doc.divisionId === actor.divisionId);
  if (!visible) return null;
  return doc;
}

export type DocumentDetail = NonNullable<Awaited<ReturnType<typeof getDocumentDetail>>>;

export async function listActiveDivisionOptions() {
  return prisma.division.findMany({ where: { isActive: true }, orderBy: { name: 'asc' }, select: { id: true, name: true } });
}

export async function listDivisions() {
  return prisma.division.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } });
}

export async function listDocumentYears(actor: Actor): Promise<number[]> {
  const rows = await prisma.document.findMany({ where: { deletedAt: null, ...visibleWhere(actor) }, select: { documentDate: true, createdAt: true } });
  const years = new Set<number>();
  for (const row of rows) { if (row.documentDate) years.add(row.documentDate.getUTCFullYear()); years.add(row.createdAt.getFullYear()); }
  return [...years].sort((a, b) => b - a);
}

function metadataToData(input: DocumentMetadataInput, divisionId: string | null) {
  return {
    title: input.title, documentNumber: input.documentNumber || null, categoryId: input.categoryId,
    documentType: input.documentType || null, documentDate: input.documentDate ? parseDateInput(input.documentDate) : null,
    receivedDate: input.receivedDate ? parseDateInput(input.receivedDate) : null, divisionId,
    sender: input.sender || null, recipient: input.recipient || null, description: input.description || null,
    tags: input.tags || null, note: input.note || null, accessLevel: input.accessLevel,
  };
}

async function assertCategoryUsable(categoryId: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { isActive: true } });
  if (!category) return { ok: false, message: "Kategori tidak ditemukan." };
  if (!category.isActive) return { ok: false, message: "Kategori tidak aktif sehingga tidak dapat dipilih." };
  return { ok: true };
}

export async function createDocument(input: { metadata: DocumentMetadataInput; file: ValidatedFile; actor: Actor }): Promise<ServiceResult<{ id: string; title: string }>> {
  if (input.actor.role === ROLES.ARCHIVIST && !input.actor.divisionId) {
    return serviceError("Akun petugas belum memiliki divisi. Hubungi admin.");
  }
  const categoryCheck = await assertCategoryUsable(input.metadata.categoryId);
  if (!categoryCheck.ok) return serviceError(categoryCheck.message, { fieldErrors: { categoryId: categoryCheck.message } });
  const divisionId = input.actor.role === ROLES.ARCHIVIST ? input.actor.divisionId : (input.actor.divisionId ?? null);
  const stored = await savePrivateFile(input.file.buffer, input.file.extension);
  const reviewStatus = input.metadata.submitForReview === "1" ? "in_review" : "none";
  try {
    const document = await prisma.document.create({
      data: {
        ...metadataToData(input.metadata, divisionId),
        reviewStatus,
        originalFileName: input.file.originalFileName, storedFileName: stored.storedFileName, storagePath: stored.storagePath,
        mimeType: input.file.mimeType, fileSize: input.file.size, uploadedById: input.actor.id,
        versions: { create: {
          versionNumber: 1, title: input.metadata.title, documentNumber: input.metadata.documentNumber || null, categoryId: input.metadata.categoryId,
          documentType: input.metadata.documentType || null, documentDate: input.metadata.documentDate ? parseDateInput(input.metadata.documentDate) : null,
          receivedDate: input.metadata.receivedDate ? parseDateInput(input.metadata.receivedDate) : null, divisionId,
          sender: input.metadata.sender || null, recipient: input.metadata.recipient || null, description: input.metadata.description || null,
          tags: input.metadata.tags || null, note: input.metadata.note || null, accessLevel: input.metadata.accessLevel,
          originalFileName: input.file.originalFileName, storedFileName: stored.storedFileName, storagePath: stored.storagePath,
          mimeType: input.file.mimeType, fileSize: input.file.size, changeNote: "Versi awal (unggah).", createdById: input.actor.id,
        }},
        ...(reviewStatus === "in_review" ? { comments: { create: { authorId: input.actor.id, action: "submit", body: "Diajukan untuk review pimpinan." } } } : {}),
      },
      select: { id: true, title: true },
    });
    return serviceOk(document);
  } catch (error) {
    await deletePrivateFile(stored.storagePath);
    throw error;
  }
}

async function getManageableDoc(id: string, actor: Actor) {
  const doc = await prisma.document.findFirst({ where: { id, deletedAt: null } });
  if (!doc) return { ok: false as const, error: serviceError("Dokumen tidak ditemukan.", { code: "NOT_FOUND" }) };
  if (!canManageDocument(actor, doc)) return { ok: false as const, error: serviceError("Anda tidak berhak mengelola dokumen ini.", { code: "FORBIDDEN" }) };
  if (doc.reviewStatus === "in_review") return { ok: false as const, error: serviceError("Dokumen sedang direview pimpinan dan tidak dapat diubah.", { code: "CONFLICT" }) };
  return { ok: true as const, doc };
}

async function nextVersionNumber(documentId: string): Promise<number> {
  const last = await prisma.documentVersion.findFirst({ where: { documentId }, orderBy: { versionNumber: "desc" }, select: { versionNumber: true } });
  return (last?.versionNumber ?? 0) + 1;
}

function snapshotFromDoc(doc: { title: string; documentNumber: string | null; categoryId: string; documentType: string | null; documentDate: Date | null; receivedDate: Date | null; divisionId: string | null; sender: string | null; recipient: string | null; description: string | null; tags: string | null; note: string | null; accessLevel: string; originalFileName: string; storedFileName: string; storagePath: string; mimeType: string; fileSize: number; }) {
  return { title: doc.title, documentNumber: doc.documentNumber, categoryId: doc.categoryId, documentType: doc.documentType, documentDate: doc.documentDate, receivedDate: doc.receivedDate, divisionId: doc.divisionId, sender: doc.sender, recipient: doc.recipient, description: doc.description, tags: doc.tags, note: doc.note, accessLevel: doc.accessLevel, originalFileName: doc.originalFileName, storedFileName: doc.storedFileName, storagePath: doc.storagePath, mimeType: doc.mimeType, fileSize: doc.fileSize };
}

export async function updateDocumentMetadata(input: { id: string; metadata: DocumentMetadataInput; actor: Actor; changeNote?: string }): Promise<ServiceResult<{ id: string; title: string }>> {
  const found = await getManageableDoc(input.id, input.actor);
  if (!found.ok) return found.error;
  const { doc } = found;
  const categoryCheck = await assertCategoryUsable(input.metadata.categoryId);
  if (!categoryCheck.ok) return serviceError(categoryCheck.message, { fieldErrors: { categoryId: categoryCheck.message } });
  // divisionId stays as-is (locked to owning division)
  const data = metadataToData(input.metadata, doc.divisionId);
  // editing an approved/rejected document resets to draft
  const nextReview = (doc.reviewStatus === "approved" || doc.reviewStatus === "rejected" || doc.reviewStatus === "changes_requested") ? "draft" : doc.reviewStatus;
  const versionNumber = await nextVersionNumber(doc.id);
  const updated = await prisma.document.update({
    where: { id: doc.id },
    data: {
      ...data, reviewStatus: nextReview,
      versions: { create: { versionNumber, ...data, originalFileName: doc.originalFileName, storedFileName: doc.storedFileName, storagePath: doc.storagePath, mimeType: doc.mimeType, fileSize: doc.fileSize, changeNote: input.changeNote || "Perubahan metadata.", createdById: input.actor.id } },
    },
    select: { id: true, title: true },
  });
  return serviceOk(updated);
}

export async function replaceDocumentFile(input: { id: string; file: ValidatedFile; actor: Actor; changeNote?: string }): Promise<ServiceResult<{ id: string; previousFileName: string }>> {
  const found = await getManageableDoc(input.id, input.actor);
  if (!found.ok) return found.error;
  const { doc } = found;
  const stored = await savePrivateFile(input.file.buffer, input.file.extension);
  const nextReview = (doc.reviewStatus === "approved" || doc.reviewStatus === "rejected" || doc.reviewStatus === "changes_requested") ? "draft" : doc.reviewStatus;
  const versionNumber = await nextVersionNumber(doc.id);
  try {
    await prisma.document.update({
      where: { id: doc.id },
      data: {
        originalFileName: input.file.originalFileName, storedFileName: stored.storedFileName, storagePath: stored.storagePath,
        mimeType: input.file.mimeType, fileSize: input.file.size, reviewStatus: nextReview,
        versions: { create: { versionNumber, ...snapshotFromDoc(doc), originalFileName: input.file.originalFileName, storedFileName: stored.storedFileName, storagePath: stored.storagePath, mimeType: input.file.mimeType, fileSize: input.file.size, changeNote: input.changeNote || "Penggantian berkas.", createdById: input.actor.id } },
      },
    });
  } catch (error) {
    await deletePrivateFile(stored.storagePath);
    throw error;
  }
  // old file kept on disk because it's referenced by previous version snapshot
  return serviceOk({ id: input.id, previousFileName: doc.originalFileName });
}

export async function archiveDocument(input: { id: string; actor: Actor; reason?: string }): Promise<ServiceResult<{ id: string; title: string }>> {
  const found = await getManageableDoc(input.id, input.actor);
  if (!found.ok) return found.error;
  const { doc } = found;
  if (doc.status === "archived") return serviceError("Dokumen sudah diarsipkan.", { code: "CONFLICT" });
  if (doc.reviewStatus === "in_review") return serviceError("Dokumen masih dalam review dan belum bisa diarsipkan.", { code: "CONFLICT" });
  await prisma.document.update({ where: { id: doc.id }, data: { status: "archived", archivedAt: new Date(), archivedById: input.actor.id } });
  return serviceOk({ id: doc.id, title: doc.title });
}

export async function restoreDocument(input: { id: string; actor: Actor }): Promise<ServiceResult<{ id: string; title: string }>> {
  const doc = await prisma.document.findFirst({ where: { id: input.id, deletedAt: null }, select: { id: true, title: true, status: true, divisionId: true } });
  if (!doc) return serviceError("Dokumen tidak ditemukan.", { code: "NOT_FOUND" });
  if (!canManageDocument(input.actor, doc)) return serviceError("Anda tidak berhak mengelola dokumen ini.", { code: "FORBIDDEN" });
  if (doc.status === "active") return serviceError("Dokumen sudah berstatus aktif.", { code: "CONFLICT" });
  await prisma.document.update({ where: { id: doc.id }, data: { status: "active", archivedAt: null, archivedById: null } });
  return serviceOk({ id: doc.id, title: doc.title });
}

export async function submitForReview(input: { id: string; actor: Actor; comment?: string }): Promise<ServiceResult<{ id: string; title: string }>> {
  const found = await getManageableDoc(input.id, input.actor);
  if (!found.ok) return found.error;
  const { doc } = found;
  if (doc.status === "archived") return serviceError("Dokumen arsip tidak dapat diajukan review.", { code: "CONFLICT" });
  if (doc.reviewStatus === "in_review") return serviceError("Dokumen sudah dalam review.", { code: "CONFLICT" });
  await prisma.document.update({ where: { id: doc.id }, data: { reviewStatus: "in_review", comments: { create: { authorId: input.actor.id, action: "submit", body: input.comment || "Diajukan untuk review pimpinan." } } } });
  return serviceOk({ id: doc.id, title: doc.title });
}

export async function decideReview(input: { id: string; actor: Actor; decision: "approved" | "changes_requested" | "rejected"; comment?: string }): Promise<ServiceResult<{ id: string; title: string }>> {
  if (input.actor.role !== ROLES.VIEWER) return serviceError("Hanya pimpinan yang dapat memberi keputusan review.", { code: "FORBIDDEN" });
  const doc = await prisma.document.findFirst({ where: { id: input.id, deletedAt: null } });
  if (!doc) return serviceError("Dokumen tidak ditemukan.", { code: "NOT_FOUND" });
  if (doc.reviewStatus !== "in_review") return serviceError("Dokumen tidak sedang dalam antrean review.", { code: "CONFLICT" });
  const actionMap = { approved: "approve", changes_requested: "request_changes", rejected: "reject" } as const;
  await prisma.document.update({ where: { id: doc.id }, data: { reviewStatus: input.decision, comments: { create: { authorId: input.actor.id, action: actionMap[input.decision], body: input.comment || null } } } });
  return serviceOk({ id: doc.id, title: doc.title });
}

export async function addReviewComment(input: { id: string; actor: Actor; body: string }): Promise<ServiceResult<{ id: string }>> {
  const doc = await prisma.document.findFirst({ where: { id: input.id, deletedAt: null }, select: { id: true, divisionId: true, accessLevel: true, uploadedById: true } });
  if (!doc) return serviceError("Dokumen tidak ditemukan.", { code: "NOT_FOUND" });
  const visible = input.actor.role === ROLES.ADMIN || input.actor.role === ROLES.VIEWER || doc.accessLevel === "public" || doc.uploadedById === input.actor.id || (!!input.actor.divisionId && doc.divisionId === input.actor.divisionId);
  if (!visible) return serviceError("Anda tidak berhak mengakses dokumen ini.", { code: "FORBIDDEN" });
  // pimpinan boleh komentar pada dokumen yang visible; petugas hanya pada dokumen divisinya/sendiri
  if (input.actor.role === ROLES.ARCHIVIST && !(doc.uploadedById === input.actor.id || canManageDocument(input.actor, doc))) return serviceError("Anda tidak berhak mengomentari dokumen ini.", { code: "FORBIDDEN" });
  const comment = await prisma.reviewComment.create({ data: { documentId: doc.id, authorId: input.actor.id, action: "comment", body: input.body }, select: { id: true } });
  return serviceOk(comment);
}

// --- Dashboard ---
export type DashboardSummary = {
  totalActive: number; totalArchived: number; addedThisMonth: number; activeCategories: number; activeUsers: number;
  inReview: number; myTotal: number; myInReview: number; actorDivisionName: string | null;
  monthlyTrend: { label: string; count: number }[];
  categoryDistribution: { name: string; count: number }[];
  divisionDistribution: { name: string; count: number }[];
  recentDocuments: DocumentListItem[];
  myRecentDocuments: DocumentListItem[];
};

function monthLabel(date: Date): string {
  const months = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  return `${months[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`;
}

export async function getDashboardSummary(actor: Actor): Promise<DashboardSummary> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const trendStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const scope = { deletedAt: null, ...visibleWhere(actor) } as Prisma.DocumentWhereInput;
  const myScope = { ...scope, uploadedById: actor.id } as Prisma.DocumentWhereInput;
  const isStaff = actor.role === ROLES.ARCHIVIST;
  const divisionScope = isStaff ? { divisionId: actor.divisionId ?? "__none__" } : {};
  const activeUsersWhere = isStaff ? { isActive: true, divisionId: actor.divisionId ?? "__none__" } : { isActive: true };
  const [totalActive, totalArchived, addedThisMonth, activeCategories, activeUsers, inReview, recentRows, trendRows, grouped, groupedDiv, myTotal, myInReview, myRecentRows] = await Promise.all([
    prisma.document.count({ where: { ...scope, status: "active" } }),
    prisma.document.count({ where: { ...scope, status: "archived" } }),
    prisma.document.count({ where: { ...scope, createdAt: { gte: startOfMonth } } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.user.count({ where: activeUsersWhere }),
    prisma.document.count({ where: { ...scope, reviewStatus: "in_review" } }),
    prisma.document.findMany({ where: scope, orderBy: { createdAt: "desc" }, take: 5, select: DOCUMENT_SELECT }),
    prisma.document.findMany({ where: { ...scope, createdAt: { gte: trendStart } }, select: { createdAt: true } }),
    prisma.document.groupBy({ by: ["categoryId"], where: { ...scope, status: "active" }, _count: { _all: true } }),
    prisma.document.groupBy({ by: ["divisionId"], where: { ...scope, status: "active", ...divisionScope }, _count: { _all: true } }),
    prisma.document.count({ where: myScope }),
    prisma.document.count({ where: { ...myScope, reviewStatus: "in_review" } }),
    prisma.document.findMany({ where: myScope, orderBy: { createdAt: "desc" }, take: 5, select: DOCUMENT_SELECT }),
  ]);
  const monthlyTrend: { label: string; count: number }[] = [];
  for (let i = 5; i >= 0; i -= 1) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); monthlyTrend.push({ label: monthLabel(d), count: 0 }); }
  for (const row of trendRows) { const b = monthlyTrend.find((m) => m.label === monthLabel(row.createdAt)); if (b) b.count += 1; }
  const sortedGroups = [...grouped].sort((a, b) => b._count._all - a._count._all).slice(0, 6);
  const catNames = sortedGroups.length ? await prisma.category.findMany({ where: { id: { in: sortedGroups.map((g) => g.categoryId) } }, select: { id: true, name: true } }) : [];
  const catMap = new Map(catNames.map((c) => [c.id, c.name]));
  const categoryDistribution = sortedGroups.map((g) => ({ name: catMap.get(g.categoryId) ?? "Tanpa kategori", count: g._count._all }));
  let actorDivisionName: string | null = null;
  let divisionDistribution: { name: string; count: number }[] = [];
  if (isStaff) {
    // petugas: hanya divisinya sendiri
    actorDivisionName = actor.divisionId ? (await prisma.division.findUnique({ where: { id: actor.divisionId }, select: { name: true } }))?.name ?? null : null;
    const divName = actorDivisionName ?? "Belum ada divisi";
    const count = groupedDiv.reduce((sum, g) => sum + g._count._all, 0);
    divisionDistribution = [{ name: divName, count }];
  } else {
    actorDivisionName = actor.divisionId ? (await prisma.division.findUnique({ where: { id: actor.divisionId }, select: { name: true } }))?.name ?? null : null;
    const sortedDiv = [...groupedDiv].sort((a, b) => b._count._all - a._count._all).slice(0, 8);
    const divIds = sortedDiv.map((g) => g.divisionId).filter((v): v is string => !!v);
    const divNames = divIds.length ? await prisma.division.findMany({ where: { id: { in: divIds } }, select: { id: true, name: true } }) : [];
    const divMap = new Map(divNames.map((d) => [d.id, d.name]));
    divisionDistribution = sortedDiv.map((g) => ({ name: g.divisionId ? (divMap.get(g.divisionId) ?? "Divisi") : "Tanpa divisi", count: g._count._all }));
  }
  const mapRow = (row: { id: string; title: string; documentNumber: string | null; divisionId: string | null; documentDate: Date | null; createdAt: Date; status: string; accessLevel: string; reviewStatus: string; uploadedById: string; category: { name: string }; division: { name: string } | null; uploadedBy: { name: string } }): DocumentListItem => ({
    id: row.id, title: row.title, documentNumber: row.documentNumber, categoryName: row.category.name,
    divisionName: row.division?.name ?? null, divisionId: row.divisionId, documentDate: row.documentDate, createdAt: row.createdAt,
    status: row.status, accessLevel: row.accessLevel, reviewStatus: row.reviewStatus, uploaderName: row.uploadedBy.name, uploadedById: row.uploadedById,
  });
  return {
    totalActive, totalArchived, addedThisMonth, activeCategories, activeUsers, inReview, myTotal, myInReview, actorDivisionName, monthlyTrend, categoryDistribution, divisionDistribution,
    recentDocuments: recentRows.map(mapRow),
    myRecentDocuments: myRecentRows.map(mapRow),
  };
}

export async function getPendingReviewDocuments(actor: Actor): Promise<DocumentListItem[]> {
  const where: Prisma.DocumentWhereInput = { deletedAt: null, reviewStatus: "in_review", status: "active", ...visibleWhere(actor) };
  const rows = await prisma.document.findMany({ where, orderBy: { updatedAt: "desc" }, take: 20, select: DOCUMENT_SELECT });
  return rows.map((row) => ({
    id: row.id, title: row.title, documentNumber: row.documentNumber, categoryName: row.category.name,
    divisionName: row.division?.name ?? null, divisionId: row.divisionId, documentDate: row.documentDate, createdAt: row.createdAt,
    status: row.status, accessLevel: row.accessLevel, reviewStatus: row.reviewStatus, uploaderName: row.uploadedBy.name, uploadedById: row.uploadedById,
  }));
}

