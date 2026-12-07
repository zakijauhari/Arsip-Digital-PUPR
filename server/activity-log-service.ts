import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { parseDateInput } from "@/lib/validation/common";
import type { ActivityLogFilterInput } from "@/lib/validation/activity";

export type ActivityLogItem = {
  id: string;
  action: string;
  description: string | null;
  ipAddress: string | null;
  createdAt: Date;
  userName: string | null;
  username: string | null;
  entityType: string | null;
  entityId: string | null;
};

export type ActivityLogResult = {
  items: ActivityLogItem[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
};

function buildWhere(filter: ActivityLogFilterInput): Prisma.ActivityLogWhereInput {
  const and: Prisma.ActivityLogWhereInput[] = [];

  if (filter.action !== "all") {
    // Mendukung filter per grup (mis. "document") maupun aksi spesifik.
    and.push(
      filter.action.includes(".")
        ? { action: filter.action }
        : { action: { startsWith: `${filter.action}.` } },
    );
  }

  const q = filter.q.trim();
  if (q) {
    and.push({
      OR: [
        { description: { contains: q } },
        { action: { contains: q } },
        { user: { is: { name: { contains: q } } } },
        { user: { is: { username: { contains: q } } } },
      ],
    });
  }

  const range: Prisma.DateTimeFilter = {};
  const from = filter.dateFrom ? parseDateInput(filter.dateFrom) : null;
  if (from) range.gte = from;
  const to = filter.dateTo ? parseDateInput(filter.dateTo) : null;
  if (to) range.lt = new Date(to.getTime() + 24 * 60 * 60 * 1000);
  if (range.gte || range.lt) and.push({ createdAt: range });

  return and.length ? { AND: and } : {};
}

export async function listActivityLogs(
  filter: ActivityLogFilterInput,
): Promise<ActivityLogResult> {
  const where = buildWhere(filter);
  const page = Math.max(1, filter.page);
  const perPage = filter.perPage;

  const [total, rows] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: { user: { select: { name: true, username: true } } },
    }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      action: row.action,
      description: row.description,
      ipAddress: row.ipAddress,
      createdAt: row.createdAt,
      userName: row.user?.name ?? null,
      username: row.user?.username ?? null,
      entityType: row.entityType,
      entityId: row.entityId,
    })),
    total,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil(total / perPage)),
  };
}

/** Daftar aksi yang pernah tercatat, untuk pilihan filter. */
export async function listRecordedActions(): Promise<string[]> {
  const rows = await prisma.activityLog.findMany({
    distinct: ["action"],
    select: { action: true },
    orderBy: { action: "asc" },
  });
  return rows.map((row) => row.action);
}

/** Aktivitas terbaru untuk dashboard (dibatasi sesuai peran oleh pemanggil). */
export async function listRecentActivities(limit = 5): Promise<ActivityLogItem[]> {
  const rows = await prisma.activityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { user: { select: { name: true, username: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    description: row.description,
    ipAddress: row.ipAddress,
    createdAt: row.createdAt,
    userName: row.user?.name ?? null,
    username: row.user?.username ?? null,
    entityType: row.entityType,
    entityId: row.entityId,
  }));
}
