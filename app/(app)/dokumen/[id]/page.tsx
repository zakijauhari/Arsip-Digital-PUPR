import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileCog,
  Pencil,
} from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS, can } from "@/lib/roles";
import { PREVIEWABLE_MIME_TYPES } from "@/lib/config";
import { formatDateID, formatDateTimeID, formatFileSize } from "@/lib/format";
import { getDocumentDetail } from "@/server/document-service";
import { archiveDocumentAction, restoreDocumentAction } from "@/features/documents/actions";
import { ArchiveForm } from "@/features/documents/archive-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge, AccessBadge } from "@/components/status-badge";
import { PageHeader } from "@/components/page-header";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Detail Dokumen",
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-2 border-b py-2 last:border-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{value}</dd>
    </div>
  );
}

export default async function DocumentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_VIEW);
  const { id } = await params;
  const status = firstParam((await searchParams).status);

  const doc = await getDocumentDetail(id);
  if (!doc) notFound();

  const canPreview = PREVIEWABLE_MIME_TYPES.includes(doc.mimeType);
  const canEdit = can(user.role, PERMISSIONS.DOCUMENT_EDIT);
  const canReplace = can(user.role, PERMISSIONS.DOCUMENT_REPLACE_FILE);
  const canArchive = can(user.role, PERMISSIONS.DOCUMENT_ARCHIVE);

  return (
    <div className="space-y-6">
      <Link
        href="/dokumen"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke daftar dokumen
      </Link>

      {status === "created" ? (
        <Alert variant="success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          <AlertDescription>Dokumen berhasil ditambahkan.</AlertDescription>
        </Alert>
      ) : null}
      {status === "updated" ? (
        <Alert variant="success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          <AlertDescription>Perubahan dokumen berhasil disimpan.</AlertDescription>
        </Alert>
      ) : null}

      <PageHeader
        eyebrow="Detail Dokumen"
        title={doc.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={doc.status} />
            <AccessBadge accessLevel={doc.accessLevel} />
            <span>{doc.category.name}</span>
          </span>
        }
        actions={
          <>
            <a
              href={`/api/dokumen/${doc.id}/unduh`}
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              <Download className="size-4" aria-hidden="true" />
              Unduh
            </a>
            {canPreview ? (
              <a
                href={`/api/dokumen/${doc.id}/pratinjau`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Eye className="size-4" aria-hidden="true" />
                Pratinjau
              </a>
            ) : null}
            {canEdit ? (
              <Link
                href={`/dokumen/${doc.id}/ubah`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Pencil className="size-4" aria-hidden="true" />
                Ubah
              </Link>
            ) : null}
            {canReplace ? (
              <Link
                href={`/dokumen/${doc.id}/ganti-berkas`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <FileCog className="size-4" aria-hidden="true" />
                Ganti berkas
              </Link>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Metadata Dokumen</CardTitle>
            <CardDescription>Informasi yang tercatat untuk dokumen ini.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl>
              <Field label="Nomor dokumen" value={<span className="font-mono text-xs">{doc.documentNumber ?? "—"}</span>} />
              <Field label="Jenis dokumen" value={doc.documentType ?? "—"} />
              <Field label="Kategori" value={doc.category.name} />
              <Field label="Unit / bidang" value={doc.unitName ?? "—"} />
              <Field label="Tanggal dokumen" value={formatDateID(doc.documentDate)} />
              <Field label="Tanggal diterima" value={formatDateID(doc.receivedDate)} />
              <Field label="Pengirim" value={doc.sender ?? "—"} />
              <Field label="Penerima" value={doc.recipient ?? "—"} />
              <Field label="Kata kunci" value={doc.tags ?? "—"} />
              <Field label="Deskripsi" value={doc.description ?? "—"} />
              <Field label="Catatan" value={doc.note ?? "—"} />
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Berkas</CardTitle>
            </CardHeader>
            <CardContent>
              <dl>
                <Field label="Nama berkas" value={doc.originalFileName} />
                <Field label="Tipe" value={<span className="font-mono text-xs">{doc.mimeType}</span>} />
                <Field label="Ukuran" value={formatFileSize(doc.fileSize)} />
                <Field label="Diunggah oleh" value={doc.uploadedBy.name} />
                <Field label="Waktu unggah" value={formatDateTimeID(doc.createdAt)} />
                <Field label="Terakhir diubah" value={formatDateTimeID(doc.updatedAt)} />
              </dl>
            </CardContent>
          </Card>

          {doc.status === "archived" ? (
            <Card>
              <CardHeader>
                <CardTitle>Arsip</CardTitle>
                <CardDescription>
                  Diarsipkan {formatDateTimeID(doc.archivedAt)}
                  {doc.archivedBy ? ` oleh ${doc.archivedBy.name}` : ""}.
                </CardDescription>
              </CardHeader>
              {canArchive ? (
                <CardContent>
                  <ConfirmActionButton
                    action={restoreDocumentAction}
                    label="Pulihkan menjadi aktif"
                    variant="secondary"
                    size="sm"
                  >
                    <input type="hidden" name="id" value={doc.id} />
                  </ConfirmActionButton>
                </CardContent>
              ) : null}
            </Card>
          ) : canArchive ? (
            <ArchiveForm action={archiveDocumentAction} documentId={doc.id} documentTitle={doc.title} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
