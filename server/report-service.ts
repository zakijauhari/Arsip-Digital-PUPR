import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { parseDateInput } from "@/lib/validation/common";
import type { ReportFilterInput } from "@/lib/validation/report";

/**
 * Batas jumlah baris yang ditampilkan/diekspor dalam satu laporan
 * (prd.md §11.1: "laporan besar diproses dengan batas yang jelas").
 * Bila terlampaui, pengguna diberi tahu bahwa hasil dipotong.
 */
export const REPORT_MAX_ROWS = 5000;

export type ReportRow = {
  id: string;
  title: string;
  documentNumber: string | null;
  categoryName: string;
  unitName: string | null;
  documentDate: Date | null;
  status: string;
  accessLevel: string;
  uploaderName: string;
  createdAt: Date;
};

export type CountRow = { label: string; count: number };

export type ReportResult = {
  rows: ReportRow[];
  total: number;
  truncated: boolean;
  maxRows: number;
  byCategory: CountRow[];
  byUnit: CountRow[];
  byStatus: CountRow[];
  byYear: CountRow[];
};

export function buildReportWhere(
  filter: ReportFilterInput,
): Prisma.DocumentWhereInput {
  const and: Prisma.DocumentWhereInput[] = [{ deletedAt: null }];

  if (filter.status !== "all") and.push({ status: filter.status });
  if (filter.categoryId) and.push({ categoryId: filter.categoryId });
  if (filter.unitName) and.push({ unitName: { equals: filter.unitName } });

  const range: Prisma.DateTimeFilter = {};
  const from = filter.dateFrom ? parseDateInput(filter.dateFrom) : null;
  if (from) range.gte = from;
  const to = filter.dateTo ? parseDateInput(filter.dateTo) : null;
  if (to) range.lt = new Date(to.getTime() + 24 * 60 * 60 * 1000);
  if (range.gte || range.lt) {
    and.push({
      OR: [{ documentDate: range }, { documentDate: null, createdAt: range }],
    });
  }

  return { AND: and };
}

export async function getReport(filter: ReportFilterInput): Promise<ReportResult> {
  const where = buildReportWhere(filter);

  const [total, rowData, categoryGroups, unitGroups, statusGroups, dateRows] =
    await Promise.all([
      prisma.document.count({ where }),
      prisma.document.findMany({
        where,
        orderBy: [{ documentDate: "desc" }, { createdAt: "desc" }],
        take: REPORT_MAX_ROWS,
        select: {
          id: true,
          title: true,
          documentNumber: true,
          unitName: true,
          documentDate: true,
          status: true,
          accessLevel: true,
          createdAt: true,
          category: { select: { name: true } },
          uploadedBy: { select: { name: true } },
        },
      }),
      prisma.document.groupBy({
        by: ["categoryId"],
        where,
        _count: { _all: true },
      }),
      prisma.document.groupBy({
        by: ["unitName"],
        where,
        _count: { _all: true },
      }),
      prisma.document.groupBy({
        by: ["status"],
        where,
        _count: { _all: true },
      }),
      prisma.document.findMany({
        where,
        select: { documentDate: true, createdAt: true },
      }),
    ]);

  const categoryIds = categoryGroups.map((group) => group.categoryId);
  const categories = categoryIds.length
    ? await prisma.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, name: true },
      })
    : [];
  const nameById = new Map(categories.map((category) => [category.id, category.name]));

  const byCategory: CountRow[] = categoryGroups
    .map((group) => ({
      label: nameById.get(group.categoryId) ?? "Tanpa kategori",
      count: group._count._all,
    }))
    .sort((a, b) => b.count - a.count);

  const byUnit: CountRow[] = unitGroups
    .map((group) => ({
      label: group.unitName ?? "(tanpa unit)",
      count: group._count._all,
    }))
    .sort((a, b) => b.count - a.count);

  const byStatus: CountRow[] = statusGroups
    .map((group) => ({
      label: group.status === "archived" ? "Diarsipkan" : "Aktif",
      count: group._count._all,
    }))
    .sort((a, b) => b.count - a.count);

  const yearCounts = new Map<number, number>();
  for (const row of dateRows) {
    const date = row.documentDate ?? row.createdAt;
    const year = date.getFullYear();
    yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);
  }
  const byYear: CountRow[] = [...yearCounts.entries()]
    .map(([year, count]) => ({ label: String(year), count }))
    .sort((a, b) => Number(b.label) - Number(a.label));

  return {
    rows: rowData.map((row) => ({
      id: row.id,
      title: row.title,
      documentNumber: row.documentNumber,
      categoryName: row.category.name,
      unitName: row.unitName,
      documentDate: row.documentDate,
      status: row.status,
      accessLevel: row.accessLevel,
      uploaderName: row.uploadedBy.name,
      createdAt: row.createdAt,
    })),
    total,
    truncated: total > REPORT_MAX_ROWS,
    maxRows: REPORT_MAX_ROWS,
    byCategory,
    byUnit,
    byStatus,
    byYear,
  };
}
