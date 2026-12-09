import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, Filter, Plus, Search, SlidersHorizontal } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS, can } from "@/lib/roles";
import { listActiveCategoryOptions } from "@/server/category-service";
import { listDivisions, listDocumentYears, listDocuments } from "@/server/document-service";
import { DocumentFilterSchema } from "@/lib/validation/document";
import { PAGE_SIZES, REVIEW_STATUS_OPTIONS } from "@/lib/config";
import { formatDateID } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/search-params";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { StatusBadge, AccessBadge, ReviewBadge } from "@/components/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata: Metadata = { title: "Dokumen" };

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<SearchParams>; }) {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_VIEW);
  const params = await searchParams;
  const sortRaw = firstParam(params.sort) || "createdAt:desc";
  const [sortField, sortOrder] = sortRaw.includes(":") ? sortRaw.split(":") : [sortRaw, "desc"];
  const scopeRaw = firstParam(params.scope) || "all";
  const raw = { q: firstParam(params.q), categoryId: firstParam(params.categoryId), divisionId: firstParam(params.divisionId), status: firstParam(params.status) || "active", reviewStatus: firstParam(params.reviewStatus) || "all", year: firstParam(params.year), dateFrom: firstParam(params.dateFrom), dateTo: firstParam(params.dateTo), sort: sortField, order: sortOrder, page: firstParam(params.page) || "1", perPage: firstParam(params.perPage) || "10", scope: scopeRaw };
  const parsed = DocumentFilterSchema.safeParse(raw);
  const filter = parsed.success ? parsed.data : DocumentFilterSchema.parse({});
  const actor = { id: user.id, role: user.role, divisionId: user.divisionId };
  const [result, categories, divisions, years] = await Promise.all([listDocuments(filter, actor), listActiveCategoryOptions(), listDivisions(), listDocumentYears(actor)]);
  const queryParams: Record<string, string> = { q: filter.q, categoryId: filter.categoryId, divisionId: filter.divisionId, status: filter.status, reviewStatus: filter.reviewStatus, year: filter.year, dateFrom: filter.dateFrom, dateTo: filter.dateTo, sort: `${filter.sort}:${filter.order}`, perPage: String(filter.perPage), scope: filter.scope };
  const hasFilter = Boolean(filter.q || filter.categoryId || filter.divisionId || filter.reviewStatus !== "all" || filter.year || filter.dateFrom || filter.dateTo || filter.status !== "active" || filter.scope !== "all");
  const mine = filter.scope === "mine";

  return (
    <div className="space-y-6">
      <PageHeader title={mine ? "Dokumen Saya" : "Manajemen Dokumen"} description={mine ? "Dokumen yang Anda unggah. Dokumen tetap dapat dikelola bersama oleh petugas dalam divisi yang sama." : "Cari, saring, dan kelola arsip dokumen. Hasil dibatasi sesuai akses Anda."} actions={can(user.role, PERMISSIONS.DOCUMENT_CREATE) ? (<Link href="/dokumen/baru" className={buttonVariants()}><Plus className="size-4" aria-hidden="true" />Tambah Dokumen</Link>) : null} />
      <Card><CardContent>
        <form method="get" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1"><Label htmlFor="q" className="sr-only">Pencarian</Label><Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><Input id="q" name="q" defaultValue={filter.q} placeholder="Cari judul, nomor, deskripsi, kata kunci…" className="pl-10" /></div>
            <div className="sm:w-44"><Label htmlFor="status" className="sr-only">Status</Label><Select id="status" name="status" defaultValue={filter.status}><option value="active">Aktif</option><option value="archived">Diarsipkan</option><option value="all">Semua status</option></Select></div>
            <div className="flex items-center gap-2"><Button type="submit"><Filter className="size-4" aria-hidden="true" />Terapkan</Button>{hasFilter ? <Link href={mine ? "/dokumen?scope=mine" : "/dokumen"} className={buttonVariants({ variant: "ghost" })}>Reset</Link> : null}</div>
          </div>
          <details className="group" open={Boolean(filter.categoryId || filter.divisionId || filter.reviewStatus !== "all" || filter.year || filter.dateFrom || filter.dateTo || filter.scope !== "all")}>
            <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-semibold text-primary select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden"><SlidersHorizontal className="size-4" aria-hidden="true" />Filter lainnya<ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2"><Label htmlFor="scope">Kepemilikan</Label><Select id="scope" name="scope" defaultValue={filter.scope}><option value="all">Semua terlihat</option><option value="mine">Milik saya</option><option value="division">Divisi saya</option></Select></div>
              <div className="space-y-2"><Label htmlFor="categoryId">Kategori</Label><Select id="categoryId" name="categoryId" defaultValue={filter.categoryId}><option value="">Semua kategori</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
              <div className="space-y-2"><Label htmlFor="divisionId">Divisi</Label><Select id="divisionId" name="divisionId" defaultValue={filter.divisionId}><option value="">Semua divisi</option>{divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
              <div className="space-y-2"><Label htmlFor="reviewStatus">Status review</Label><Select id="reviewStatus" name="reviewStatus" defaultValue={filter.reviewStatus}><option value="all">Semua</option>{REVIEW_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select></div>
              <div className="space-y-2"><Label htmlFor="year">Tahun</Label><Select id="year" name="year" defaultValue={filter.year}><option value="">Semua tahun</option>{years.map((year) => <option key={year} value={String(year)}>{year}</option>)}</Select></div>
              <div className="space-y-2"><Label htmlFor="sort">Urutkan</Label><Select id="sort" name="sort" defaultValue={`${filter.sort}:${filter.order}`}><option value="createdAt:desc">Terbaru diunggah</option><option value="createdAt:asc">Terlama diunggah</option><option value="documentDate:desc">Tanggal dokumen terbaru</option><option value="documentDate:asc">Tanggal dokumen terlama</option><option value="title:asc">Judul A–Z</option><option value="title:desc">Judul Z–A</option></Select></div>
              <div className="space-y-2"><Label htmlFor="dateFrom">Tanggal awal</Label><Input id="dateFrom" name="dateFrom" type="date" defaultValue={filter.dateFrom} /></div>
              <div className="space-y-2"><Label htmlFor="dateTo">Tanggal akhir</Label><Input id="dateTo" name="dateTo" type="date" defaultValue={filter.dateTo} /></div>
              <div className="space-y-2"><Label htmlFor="perPage">Baris per halaman</Label><Select id="perPage" name="perPage" defaultValue={String(filter.perPage)}>{PAGE_SIZES.map((size) => <option key={size} value={String(size)}>{size}</option>)}</Select></div>
            </div>
          </details>
        </form>
      </CardContent></Card>

      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">Menampilkan <span className="font-semibold text-foreground tabular-nums">{result.items.length}</span> dari <span className="font-semibold text-foreground tabular-nums">{result.total}</span> dokumen.</p>
        {result.total === 0 ? <EmptyState title="Tidak ada dokumen ditemukan" description={hasFilter ? "Coba ubah atau reset filter pencarian." : "Belum ada dokumen."} /> : (
          <div className="surface overflow-hidden"><Table><TableHeader><TableRow><TableHead>Judul</TableHead><TableHead>Nomor</TableHead><TableHead>Divisi</TableHead><TableHead>Tanggal</TableHead><TableHead>Status</TableHead><TableHead>Review</TableHead><TableHead>Akses</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
            <TableBody>{result.items.map((doc) => (
              <TableRow key={doc.id}>
                <TableCell className="max-w-64"><Link href={`/dokumen/${doc.id}`} className="line-clamp-2 font-semibold hover:text-primary hover:underline">{doc.title}</Link><p className="text-xs text-muted-foreground">oleh {doc.uploaderName}{doc.uploadedById === user.id ? " · Milik Anda" : ""}</p></TableCell>
                <TableCell className="font-mono text-xs">{doc.documentNumber ?? "—"}</TableCell>
                <TableCell>{doc.divisionName ?? "—"}</TableCell>
                <TableCell className="text-sm">{formatDateID(doc.documentDate ?? doc.createdAt)}</TableCell>
                <TableCell><StatusBadge status={doc.status} /></TableCell>
                <TableCell><ReviewBadge status={doc.reviewStatus} /></TableCell>
                <TableCell><AccessBadge accessLevel={doc.accessLevel} /></TableCell>
                <TableCell className="text-right"><Link href={`/dokumen/${doc.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Detail</Link></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table></div>
        )}
        <Pagination basePath="/dokumen" params={queryParams} page={result.page} pageCount={result.pageCount} />
      </div>
    </div>
  );
}
