import type { Metadata } from "next";
import Link from "next/link";
import { Download, Filter } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { listActiveCategoryOptions } from "@/server/category-service";
import { listDocumentUnits } from "@/server/document-service";
import { getReport } from "@/server/report-service";
import { ReportFilterSchema } from "@/lib/validation/report";
import { formatDateID } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/search-params";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Laporan",
};

function SummaryTable({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        {rows.length === 0 ? (
          <p className="px-4 text-sm text-muted-foreground">Tidak ada data.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{title}</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.label}>
                  <TableCell>{row.label}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission(PERMISSIONS.REPORT_VIEW);
  const params = await searchParams;

  const parsed = ReportFilterSchema.safeParse({
    dateFrom: firstParam(params.dateFrom),
    dateTo: firstParam(params.dateTo),
    categoryId: firstParam(params.categoryId),
    unitName: firstParam(params.unitName),
    status: firstParam(params.status) || "all",
  });
  const filter = parsed.success ? parsed.data : ReportFilterSchema.parse({});

  const [report, categories, units] = await Promise.all([
    getReport(filter),
    listActiveCategoryOptions(),
    listDocumentUnits(),
  ]);

  const query = new URLSearchParams({
    dateFrom: filter.dateFrom,
    dateTo: filter.dateTo,
    categoryId: filter.categoryId,
    unitName: filter.unitName,
    status: filter.status,
  }).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analitik"
        title="Laporan &"
        accent="Statistik"
        description="Rekap arsip berdasarkan rentang tanggal, kategori, unit, dan status."
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/laporan/export?${query}&format=xlsx`}
              className={buttonVariants({ variant: "outline" })}
            >
              <Download className="size-4" aria-hidden="true" />
              Ekspor XLSX
            </a>
            <a
              href={`/api/laporan/export?${query}`}
              className={buttonVariants({ variant: "ghost" })}
            >
              <Download className="size-4" aria-hidden="true" />
              Ekspor CSV
            </a>
          </div>
        }
      />

      <Card>
        <CardContent>
          <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="dateFrom">Tanggal awal</Label>
              <Input id="dateFrom" name="dateFrom" type="date" defaultValue={filter.dateFrom} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateTo">Tanggal akhir</Label>
              <Input id="dateTo" name="dateTo" type="date" defaultValue={filter.dateTo} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="categoryId">Kategori</Label>
              <Select id="categoryId" name="categoryId" defaultValue={filter.categoryId}>
                <option value="">Semua kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="unitName">Unit / bidang</Label>
              <Select id="unitName" name="unitName" defaultValue={filter.unitName}>
                <option value="">Semua unit</option>
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select id="status" name="status" defaultValue={filter.status}>
                <option value="all">Semua status</option>
                <option value="active">Aktif</option>
                <option value="archived">Diarsipkan</option>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button type="submit">
                <Filter className="size-4" aria-hidden="true" />
                Terapkan
              </Button>
              <Link href="/laporan" className={buttonVariants({ variant: "ghost" })}>
                Reset
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card size="sm">
          <CardContent>
            <p className="text-sm text-muted-foreground">Total dokumen</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{report.total}</p>
          </CardContent>
        </Card>
        {report.byStatus.map((row) => (
          <Card key={row.label} size="sm">
            <CardContent>
              <p className="text-sm text-muted-foreground">{row.label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{row.count}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {report.truncated ? (
        <Alert variant="destructive">
          <AlertDescription>
            Hasil ditampilkan maksimal {report.maxRows} baris (prd.md §11.1). Persempit rentang
            tanggal atau filter untuk laporan yang lebih kecil.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <SummaryTable title="Per Kategori" rows={report.byCategory} />
        <SummaryTable title="Per Unit" rows={report.byUnit} />
        <SummaryTable title="Per Tahun" rows={report.byYear} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Dokumen</CardTitle>
          <CardDescription>
            Menampilkan {report.rows.length} dari {report.total} dokumen sesuai filter.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {report.rows.length === 0 ? (
            <div className="px-4">
              <EmptyState
                title="Tidak ada dokumen"
                description="Tidak ada dokumen yang cocok dengan filter laporan."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Judul</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="max-w-64">
                      <Link href={`/dokumen/${row.id}`} className="line-clamp-2 font-medium hover:underline">
                        {row.title}
                      </Link>
                    </TableCell>
                    <TableCell>{row.categoryName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {row.unitName ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDateID(row.documentDate ?? row.createdAt)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
