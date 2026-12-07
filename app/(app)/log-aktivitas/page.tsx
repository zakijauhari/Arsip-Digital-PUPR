import type { Metadata } from "next";
import Link from "next/link";
import { Filter, Search } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { listActivityLogs, listRecordedActions } from "@/server/activity-log-service";
import { actionGroup, actionLabel } from "@/lib/activity-actions";
import { ActivityLogFilterSchema } from "@/lib/validation/activity";
import { formatDateTimeID } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/search-params";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Log Aktivitas",
};

const GROUP_OPTIONS = ["auth", "document", "category", "user", "profile", "report"] as const;

export default async function ActivityLogsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission(PERMISSIONS.ACTIVITY_LOG_VIEW);
  const params = await searchParams;

  const parsed = ActivityLogFilterSchema.safeParse({
    q: firstParam(params.q),
    action: firstParam(params.action) || "all",
    dateFrom: firstParam(params.dateFrom),
    dateTo: firstParam(params.dateTo),
    page: firstParam(params.page) || "1",
    perPage: firstParam(params.perPage) || "20",
  });
  const filter = parsed.success ? parsed.data : ActivityLogFilterSchema.parse({});

  const [result, actions] = await Promise.all([
    listActivityLogs(filter),
    listRecordedActions(),
  ]);

  const queryParams: Record<string, string> = {
    q: filter.q,
    action: filter.action,
    dateFrom: filter.dateFrom,
    dateTo: filter.dateTo,
    perPage: String(filter.perPage),
  };

  const hasFilter = Boolean(
    filter.q || filter.action !== "all" || filter.dateFrom || filter.dateTo,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit"
        title="Log"
        accent="Aktivitas"
        description="Aksi penting tercatat otomatis. Kata sandi, token, dan isi berkas tidak pernah dicatat."
      />

      <Card>
        <CardContent>
          <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2 lg:col-span-2">
              <Label htmlFor="q">Pencarian</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="q"
                  name="q"
                  defaultValue={filter.q}
                  placeholder="Nama pengguna, deskripsi, atau kode aksi…"
                  className="pl-8"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="action">Jenis aktivitas</Label>
              <Select id="action" name="action" defaultValue={filter.action}>
                <option value="all">Semua aktivitas</option>
                <optgroup label="Kelompok">
                  {GROUP_OPTIONS.map((group) => (
                    <option key={group} value={group}>
                      {actionGroup(`${group}.x`)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Aksi spesifik">
                  {actions.map((action) => (
                    <option key={action} value={action}>
                      {actionLabel(action)}
                    </option>
                  ))}
                </optgroup>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateFrom">Tanggal awal</Label>
              <Input id="dateFrom" name="dateFrom" type="date" defaultValue={filter.dateFrom} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateTo">Tanggal akhir</Label>
              <Input id="dateTo" name="dateTo" type="date" defaultValue={filter.dateTo} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="perPage">Baris per halaman</Label>
              <Select id="perPage" name="perPage" defaultValue={String(filter.perPage)}>
                <option value="20">20</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button type="submit">
                <Filter className="size-4" aria-hidden="true" />
                Terapkan
              </Button>
              {hasFilter ? (
                <Link href="/log-aktivitas" className={buttonVariants({ variant: "ghost" })}>
                  Reset
                </Link>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Menampilkan {result.items.length} dari {result.total} catatan.
        </p>

        {result.total === 0 ? (
          <EmptyState
            title="Belum ada aktivitas tercatat"
            description={hasFilter ? "Tidak ada aktivitas yang cocok dengan filter." : undefined}
          />
        ) : (
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Pengguna</TableHead>
                  <TableHead>Aktivitas</TableHead>
                  <TableHead>Keterangan</TableHead>
                  <TableHead>IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.items.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatDateTimeID(log.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {log.userName ? `${log.userName} (@${log.username})` : "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="flex flex-col gap-1">
                        <Badge variant="outline" className="w-fit">
                          {actionGroup(log.action)}
                        </Badge>
                        <span>{actionLabel(log.action)}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {log.action}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-md whitespace-normal text-sm text-muted-foreground">
                      {log.description ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.ipAddress ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <Pagination
          basePath="/log-aktivitas"
          params={queryParams}
          page={result.page}
          pageCount={result.pageCount}
        />
      </div>
    </div>
  );
}
