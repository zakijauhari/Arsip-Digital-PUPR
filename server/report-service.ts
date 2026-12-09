import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { parseDateInput } from "@/lib/validation/common";
import type { ReportFilterInput } from "@/lib/validation/report";
import type { Actor } from "@/server/document-service";
import { visibleWhere } from "@/server/document-service";

export type ReportRow = {
  id: string; title: string; documentNumber: string | null; categoryName: string; documentType: string | null;
  documentDate: Date | null; divisionName: string | null; sender: string | null; recipient: string | null;
  status: string; accessLevel: string; reviewStatus: string; createdAt: Date; uploaderName: string;
};

function buildDateCondition(filter: ReportFilterInput): Prisma.DocumentWhereInput | null {
  let start: Date | null = null; let endExclusive: Date | null = null;
  if (filter.year) { const y = Number(filter.year); start = new Date(Date.UTC(y, 0, 1)); endExclusive = new Date(Date.UTC(y + 1, 0, 1)); }
  const from = filter.dateFrom ? parseDateInput(filter.dateFrom) : null;
  if (from && (!start || from > start)) start = from;
  const to = filter.dateTo ? parseDateInput(filter.dateTo) : null;
  if (to) { const toEnd = new Date(to.getTime() + 86400000); if (!endExclusive || toEnd < endExclusive) endExclusive = toEnd; }
  if (!start && !endExclusive) return null;
  const range: Prisma.DateTimeFilter = {}; if (start) range.gte = start; if (endExclusive) range.lt = endExclusive;
  return { OR: [{ documentDate: range }, { documentDate: null, createdAt: range }] };
}

export function buildReportWhere(filter: ReportFilterInput, actor: Actor): Prisma.DocumentWhereInput {
  const and: Prisma.DocumentWhereInput[] = [{ deletedAt: null }, visibleWhere(actor)];
  if (filter.categoryId) and.push({ categoryId: filter.categoryId });
  if (filter.divisionId) and.push({ divisionId: filter.divisionId });
  if (filter.status !== "all") and.push({ status: filter.status });
  if (filter.reviewStatus !== "all") and.push({ reviewStatus: filter.reviewStatus });
  const date = buildDateCondition(filter); if (date) and.push(date);
  return { AND: and };
}

export async function getReportData(filter: ReportFilterInput, actor: Actor) {
  const where = buildReportWhere(filter, actor);
  const maxRows = 5000;
  const [total, active, archived, inReview, byCategory, byDivision, byYear, rows] = await Promise.all([
    prisma.document.count({ where }),
    prisma.document.count({ where: { AND: [where, { status: "active" }] } }),
    prisma.document.count({ where: { AND: [where, { status: "archived" }] } }),
    prisma.document.count({ where: { AND: [where, { reviewStatus: "in_review" }] } }),
    prisma.document.groupBy({ by: ["categoryId"], where, _count: { _all: true } }),
    prisma.document.groupBy({ by: ["divisionId"], where, _count: { _all: true } }),
    prisma.$queryRawUnsafe<{ label: string; count: number }[]>("SELECT strftime('%Y', COALESCE(documentDate, createdAt)) as label, COUNT(*) as count FROM Document WHERE id IN (SELECT id FROM Document) GROUP BY label ORDER BY label DESC").catch(() => [] as {label:string;count:number}[]),
    prisma.document.findMany({ where, orderBy: [{ documentDate: "desc" }, { createdAt: "desc" }], take: maxRows, select: { id: true, title: true, documentNumber: true, documentType: true, documentDate: true, sender: true, recipient: true, status: true, accessLevel: true, reviewStatus: true, createdAt: true, category: { select: { name: true } }, division: { select: { name: true } }, uploadedBy: { select: { name: true } } } }),
  ]);
  // recompute byYear properly scoped
  const yearRows = await prisma.document.findMany({ where, select: { documentDate: true, createdAt: true } });
  const yearMap = new Map<string, number>();
  for (const r of yearRows) { const y = String((r.documentDate ?? r.createdAt).getUTCFullYear()); yearMap.set(y, (yearMap.get(y) ?? 0) + 1); }
  const byYearAgg = Array.from(yearMap.entries()).map(([label, count]) => ({ label, count })).sort((a,b)=>b.label.localeCompare(a.label));

  const catIds = byCategory.map((g) => g.categoryId);
  const divIds = byDivision.map((g) => g.divisionId).filter((v): v is string => !!v);
  const [cats, divs] = await Promise.all([
    catIds.length ? prisma.category.findMany({ where: { id: { in: catIds } }, select: { id: true, name: true } }) : Promise.resolve([]),
    divIds.length ? prisma.division.findMany({ where: { id: { in: divIds } }, select: { id: true, name: true } }) : Promise.resolve([]),
  ]);
  const catMap = new Map(cats.map((c) => [c.id, c.name]));
  const divMap = new Map(divs.map((d) => [d.id, d.name]));
  return {
    total, maxRows, truncated: total > maxRows,
    byStatus: [{ label: "Aktif", count: active }, { label: "Diarsipkan", count: archived }],
    inReview,
    byCategory: byCategory.map((g) => ({ label: catMap.get(g.categoryId) ?? "Tanpa kategori", count: g._count._all })).sort((a,b)=>b.count-a.count),
    byDivision: byDivision.map((g) => ({ label: g.divisionId ? (divMap.get(g.divisionId) ?? "Divisi") : "Tanpa divisi", count: g._count._all })).sort((a,b)=>b.count-a.count),
    byYear: byYearAgg,
    rows: rows.map((r) => ({ id: r.id, title: r.title, documentNumber: r.documentNumber, categoryName: r.category.name, documentType: r.documentType, documentDate: r.documentDate, divisionName: r.division?.name ?? null, sender: r.sender, recipient: r.recipient, status: r.status, accessLevel: r.accessLevel, reviewStatus: r.reviewStatus, createdAt: r.createdAt, uploaderName: r.uploadedBy.name })),
    generatedAt: new Date(),
  };
}
