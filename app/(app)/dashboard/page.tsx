import type { Metadata } from "next";
import Link from "next/link";
import { FileText, FolderOpen, Inbox, Plus, Users } from "lucide-react";
import { cn } from "cn";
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

export const metadata: Metadata = {
  title: "Dashboard",
};

function HeroStat({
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
    <div className="min-w-0 lg:border-l lg:border-white/12 lg:pl-6 lg:first:border-l-0 lg:first:pl-0">
      <div className="flex items-center gap-2 text-sm text-sidebar-foreground/75">
        <Icon className="size-4 text-sidebar-primary" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-2 text-4xl font-bold tracking-tight text-white tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-sidebar-foreground/60">{hint}</p> : null}
    </div>
  );
}

/** Grafik batang bulanan (HTML/CSS, tanpa dependensi). Bulan terakhir disorot. */
function TrendChart({ data }: { data: { label: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((item) => item.count));
  return (
    <ul
      className="flex h-52 items-stretch gap-3"
      aria-label={`Tren dokumen: ${data.map((item) => `${item.label} ${item.count}`).join(", ")}`}
    >
      {data.map((item, index) => {
        const isCurrent = index === data.length - 1;
        return (
          <li key={item.label} className="flex min-w-0 flex-1 flex-col items-center gap-2">
            <div className="flex w-full flex-1 items-end justify-center">
              <div
                className={cn(
                  "bar-grow w-full max-w-14 rounded-t-xl rounded-b-md",
                  isCurrent ? "bg-primary" : "bg-primary/20",
                )}
                style={{
                  height: item.count === 0 ? "4px" : `${(item.count / max) * 100}%`,
                  animationDelay: `${index * 60}ms`,
                }}
              />
            </div>
            <span
              className={cn(
                "text-sm font-semibold tabular-nums",
                isCurrent ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {item.count}
            </span>
            <span className="text-xs text-muted-foreground">{item.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default async function DashboardPage() {
  const user = await requirePermission(PERMISSIONS.DASHBOARD_VIEW);
  const summary = await getDashboardSummary();

  // Viewer tidak diperlihatkan aktivitas pengguna lain (prd.md §5.2).
  const showActivity = user.role !== ROLES.VIEWER;
  const recentActivities = showActivity ? await listRecentActivities(5) : [];

  const categoryMax = Math.max(1, ...summary.categoryDistribution.map((item) => item.count));
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  return (
    <div className="space-y-6">
      {/* Sapaan + angka kunci dalam satu panel kertas gambar teknik. */}
      <section className="blueprint overflow-hidden rounded-3xl bg-sidebar p-6 text-sidebar-foreground shadow-xl shadow-sidebar/20 sm:p-8">
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Halo, {firstName}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-sidebar-foreground/75">
              Ini kondisi arsip dinas saat ini. Angka dihitung langsung dari basis data.
            </p>
          </div>
          {can(user.role, PERMISSIONS.DOCUMENT_CREATE) ? (
            <Link
              href="/dokumen/baru"
              className={cn(
                buttonVariants({ size: "lg" }),
                "bg-sidebar-primary text-sidebar-primary-foreground shadow-none hover:bg-sidebar-primary/90",
              )}
            >
              <Plus className="size-4" aria-hidden="true" />
              Tambah dokumen
            </Link>
          ) : null}
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-white/12 pt-6 lg:grid-cols-4">
          <HeroStat label="Dokumen aktif" value={summary.totalActive} icon={FileText} hint="Siap ditelusuri" />
          <HeroStat label="Diarsipkan" value={summary.totalArchived} icon={Inbox} hint="Disimpan, tidak aktif" />
          <HeroStat label="Kategori aktif" value={summary.activeCategories} icon={FolderOpen} />
          <HeroStat label="Pengguna aktif" value={summary.activeUsers} icon={Users} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>Dokumen masuk per bulan</CardTitle>
                <CardDescription className="mt-1">Enam bulan terakhir.</CardDescription>
              </div>
              <div className="rounded-xl bg-primary/8 px-3 py-1.5 text-right">
                <p className="text-lg leading-none font-bold tabular-nums text-primary">
                  {summary.addedThisMonth}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">bulan ini</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <TrendChart data={summary.monthlyTrend} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Kategori terbanyak</CardTitle>
            <CardDescription>Dokumen aktif per kategori.</CardDescription>
          </CardHeader>
          <CardContent>
            {summary.categoryDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada dokumen aktif.</p>
            ) : (
              <ul className="space-y-4">
                {summary.categoryDistribution.map((item, index) => (
                  <li key={item.name} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2">
                    <span className="truncate text-sm leading-none font-medium" title={item.name}>
                      {item.name}
                    </span>
                    <span className="text-sm leading-none font-semibold tabular-nums">
                      {item.count}
                    </span>
                    <div className="col-span-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          index === 0 ? "bg-primary" : "bg-primary/35",
                        )}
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

      <div className={cn("grid gap-6", showActivity && "lg:grid-cols-5")}>
        <Card className={cn(showActivity && "lg:col-span-3")}>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>Dokumen terbaru</CardTitle>
                <CardDescription className="mt-1">Lima dokumen yang terakhir ditambahkan.</CardDescription>
              </div>
              <Link
                href="/dokumen"
                className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Lihat semua
              </Link>
            </div>
          </CardHeader>
          <CardContent className="px-0">
            {summary.recentDocuments.length === 0 ? (
              <div className="px-5">
                <EmptyState
                  title="Belum ada dokumen"
                  description="Tambahkan dokumen untuk mulai mengisi arsip."
                />
              </div>
            ) : (
              <ul className="divide-y divide-border/60">
                {summary.recentDocuments.map((document) => (
                  <li key={document.id}>
                    <Link
                      href={`/dokumen/${document.id}`}
                      className="group flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                        <FileText className="size-[1.125rem]" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold group-hover:text-primary">
                          {document.title}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                          <span>{document.categoryName}</span>
                          {document.documentNumber ? (
                            <span className="font-mono">{document.documentNumber}</span>
                          ) : null}
                        </span>
                      </span>
                      <span className="hidden shrink-0 flex-col items-end gap-1.5 sm:flex">
                        <StatusBadge status={document.status} />
                        <span className="text-xs text-muted-foreground">
                          {formatDateID(document.documentDate ?? document.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {showActivity ? (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Aktivitas terbaru</CardTitle>
              <CardDescription>Lima aktivitas terakhir pada sistem.</CardDescription>
            </CardHeader>
            <CardContent>
              {recentActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
              ) : (
                <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-border">
                  {recentActivities.map((activity) => (
                    <li key={activity.id} className="relative pl-6">
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 left-0 size-[11px] rounded-full bg-card ring-2 ring-primary/50"
                      />
                      <p className="text-sm font-semibold">{actionLabel(activity.action)}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {activity.description ?? "—"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground/80">
                        {activity.userName ?? "Sistem"}, {formatDateTimeID(activity.createdAt)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
