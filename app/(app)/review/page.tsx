import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { getPendingReviewDocuments } from "@/server/document-service";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ReviewBadge, StatusBadge } from "@/components/status-badge";
import { formatDateID } from "@/lib/format";

export const metadata: Metadata = { title: "Perlu Review" };

export default async function ReviewQueuePage() {
  const actor = await requirePermission(PERMISSIONS.DOCUMENT_REVIEW_DECIDE);
  const items = await getPendingReviewDocuments(actor);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Pimpinan" title="Antrean" accent="Review" description="Dokumen yang menunggu keputusan pimpinan. Buka dokumen untuk menyetujui, meminta revisi, atau menolak." />
      <Card>
        <CardHeader><CardTitle>Dokumen Menunggu Review</CardTitle><CardDescription>{items.length} dokumen dalam antrean.</CardDescription></CardHeader>
        <CardContent className="px-0">
          {items.length === 0 ? <div className="px-4"><EmptyState title="Tidak ada antrean" description="Semua dokumen sudah diputuskan atau belum ada yang diajukan." /></div> : (
            <Table>
              <TableHeader><TableRow><TableHead>Judul</TableHead><TableHead>Divisi</TableHead><TableHead>Kategori</TableHead><TableHead>Tanggal</TableHead><TableHead>Review</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{items.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="max-w-72"><Link href={`/dokumen/${doc.id}`} className="line-clamp-2 font-medium hover:underline">{doc.title}</Link><p className="text-xs text-muted-foreground">{doc.documentNumber ?? "Tanpa nomor"} · {doc.uploaderName}</p></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{doc.divisionName ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{doc.categoryName}</TableCell>
                  <TableCell className="text-sm">{formatDateID(doc.documentDate ?? doc.createdAt)}</TableCell>
                  <TableCell><ReviewBadge status={doc.reviewStatus} /></TableCell>
                  <TableCell><StatusBadge status={doc.status} /></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
