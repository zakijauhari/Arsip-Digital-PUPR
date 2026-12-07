import type { Metadata } from "next";
import Link from "next/link";
import { FileText, FolderOpen, Inbox, Plus, Users } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS, ROLES, can } from "@/lib/roles";
import { formatDateID, formatDateTimeID } from "@/lib/format";
import { getDashboardSummary } from "@/server/document-service";
import { listRecentActivities } from "@/server/activity-log-service";
import { actionLabel } from "@/lib/activity-actions";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Dashboard",
};

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: number;
  hint?: string;
  icon: typeof FileText;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="micro-label">{label}</p>
        <Icon className="size-4 text-muted-foreground/70" aria-hidden="true" />
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/** Grafik area sederhana untuk tren bulanan (SVG, tanpa dependensi). */
function TrendChart({ data }: { data: { label: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((item) => item.count));
  const width = 320;
  const height = 120;
  const pad = 10;
  const n = data.length;
  const xAt = (index: number) =>
    n <= 1 ? width / 2 : pad + (index * (width - pad * 2)) / (n - 1);
  const yAt = (value: number) => pad + (1 - value / max) * (height - pad * 2);
  const line = data
    .map((item, index) => `${index === 0 ? "M" : "L"}${xAt(index).toFixed(1)},${yAt(item.count).toFixed(1)}`)
    .join(" ");
  const area = `${line} L${xAt(n - 1).toFixed(1)},${height} L${xAt(0).toFixed(1)},${height} Z`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="h-32 w-full"
        role="img"
        aria-label={`Tren dokumen: ${data.map((item) => `${item.label} ${item.count}`).join(", ")}`}
      >
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--chart-1)", stopOpacity: 0.3 }} />
            <stop offset="100%" style={{ stopColor: "var(--chart-1)", stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#trend-fill)" />
        <path
          d={line}
          fill="none"
          className="stroke-chart-1"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <ul className="mt-3 flex justify-between gap-1">
        {data.map((item) => (
          <li key={item.label} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-sm font-medium tabular-nums">{item.count}</span>
            <span className="micro-label">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requirePermission(PERMISSIONS.DASHBOARD_VIEW);
  const summary = await getDashboardSummary();

  // Viewer tidak diperlihatkan aktivitas pengguna lain (prd.md §5.2).
  const showActivity = user.role !== ROLES.VIEWER;
  const recentActivities = showActivity ? await listRecentActivities(5) : [];

  const categoryMax = Math.max(1, ...summary.categoryDistribution.map((item) => item.count));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Dashboard"
        title="Ringkasan"
        accent="Kearsipan"
        description={`Selamat datang, ${user.name}. Statistik dihitung langsung dari basis data.`}
        actions={
          can(user.role, PERMISSIONS.DOCUMENT_CREATE) ? (
            <Link href="/dokumen/baru" className={buttonVariants()}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah Dokumen
            </Link>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Dokumen Aktif" value={summary.totalActive} icon={FileText} hint="Siap ditelusuri" />
        <StatCard label="Diarsipkan" value={summary.totalArchived} icon={Inbox} hint="Disimpan, tidak aktif" />
        <StatCard label="Kategori Aktif" value={summary.activeCategories} icon={FolderOpen} />
        <StatCard label="Pengguna Aktif" value={summary.activeUsers} icon={Users} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Tren 6 Bulan Terakhir</CardTitle>
              <span className="flex items-baseline gap-1.5">
                <span className="text-lg font-semibold tabular-nums text-primary">
                  {summary.addedThisMonth}
                </span>
                <span className="micro-label">bulan ini</span>
              </span>
            </div>
            <CardDescription>Jumlah dokumen yang ditambahkan per bulan.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart data={summary.monthlyTrend} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sebaran per Kategori</CardTitle>
            <CardDescription>Dokumen aktif per kategori teratas.</CardDescription>
          </CardHeader>
          <CardContent>
            {summary.categoryDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada dokumen aktif.</p>
            ) : (
              <ul className="space-y-4">
                {summary.categoryDistribution.map((item) => (
                  <li key={item.name} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5">
                    <span
                      className="truncate text-sm leading-none"
                      title={item.name}
                    >
                      {item.name}
                    </span>
                    <span className="text-sm leading-none tabular-nums text-muted-foreground">
                      {item.count}
                    </span>
                    <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-chart-2"
                        style={{ width: `${(item.count / categoryMax) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dokumen Terbaru</CardTitle>
          <CardDescription>Lima dokumen yang terakhir ditambahkan.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {summary.recentDocuments.length === 0 ? (
            <div className="px-4">
              <EmptyState
                title="Belum ada dokumen"
                description="Tambahkan dokumen untuk mulai mengisi arsip."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Judul</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Nomor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tanggal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.recentDocuments.map((document) => (
                  <TableRow key={document.id}>
                    <TableCell className="max-w-64">
                      <Link
                        href={`/dokumen/${document.id}`}
                        className="line-clamp-2 font-medium hover:underline"
                      >
                        {document.title}
                      </Link>
                    </TableCell>
                    <TableCell>{document.categoryName}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {document.documentNumber ?? "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={document.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDateID(document.documentDate ?? document.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {showActivity ? (
        <Card>
          <CardHeader>
            <CardTitle>Aktivitas Terbaru</CardTitle>
            <CardDescription>Lima aktivitas terakhir pada sistem.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
            ) : (
              <ul className="space-y-3">
                {recentActivities.map((activity) => (
                  <li key={activity.id} className="flex items-start justify-between gap-3 border-b pb-2 last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{actionLabel(activity.action)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {activity.description ?? "—"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs text-muted-foreground">
                        {activity.userName ?? "Sistem"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTimeID(activity.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
