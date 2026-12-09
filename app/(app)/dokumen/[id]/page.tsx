import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Download, Eye, FileCog, Pencil, Send, MessageSquare } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS, can, ROLES } from "@/lib/roles";
import { PREVIEWABLE_MIME_TYPES } from "@/lib/config";
import { formatDateID, formatDateTimeID, formatFileSize } from "@/lib/format";
import { getDocumentDetail } from "@/server/document-service";
import { archiveDocumentAction, restoreDocumentAction, submitForReviewFormAction, reviewDecisionFormAction, addReviewCommentFormAction } from "@/features/documents/actions";
import { ArchiveForm } from "@/features/documents/archive-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge, AccessBadge, ReviewBadge } from "@/components/status-badge";
import { PageHeader } from "@/components/page-header";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { firstParam, type SearchParams } from "@/lib/search-params";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Detail Dokumen" };

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (<div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-2 border-b py-2 last:border-0"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-sm break-words">{value}</dd></div>);
}

export default async function DocumentDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams>; }) {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_VIEW);
  const { id } = await params;
  const status = firstParam((await searchParams).status);
  const doc = await getDocumentDetail(id, user);
  if (!doc) notFound();

  const canPreview = PREVIEWABLE_MIME_TYPES.includes(doc.mimeType);
  const isOwnerDiv = (user.role === ROLES.ADMIN) || (!!user.divisionId && user.divisionId === doc.divisionId);
  const canEdit = can(user.role, PERMISSIONS.DOCUMENT_EDIT) && isOwnerDiv && doc.reviewStatus !== "in_review";
  const canReplace = can(user.role, PERMISSIONS.DOCUMENT_REPLACE_FILE) && isOwnerDiv && doc.reviewStatus !== "in_review";
  const canArchive = can(user.role, PERMISSIONS.DOCUMENT_ARCHIVE) && isOwnerDiv && doc.reviewStatus !== "in_review";
  const canSubmitReview = can(user.role, PERMISSIONS.DOCUMENT_SUBMIT_REVIEW) && isOwnerDiv && ["draft","changes_requested","rejected","none"].includes(doc.reviewStatus);
  const canDecide = can(user.role, PERMISSIONS.DOCUMENT_REVIEW_DECIDE) && doc.reviewStatus === "in_review";

  return (
    <div className="space-y-6">
      <Link href="/dokumen" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}><ArrowLeft className="size-4" aria-hidden="true" />Kembali ke daftar dokumen</Link>
      {status === "created" ? <Alert variant="success"><CheckCircle2 className="size-4" aria-hidden="true" /><AlertDescription>Dokumen berhasil ditambahkan.</AlertDescription></Alert> : null}
      {status === "updated" ? <Alert variant="success"><CheckCircle2 className="size-4" aria-hidden="true" /><AlertDescription>Perubahan dokumen berhasil disimpan.</AlertDescription></Alert> : null}

      <PageHeader eyebrow="Detail Dokumen" title={doc.title} description={<span className="flex flex-wrap items-center gap-2"><StatusBadge status={doc.status} /><AccessBadge accessLevel={doc.accessLevel} /><ReviewBadge status={doc.reviewStatus} /><span>{doc.category.name}</span></span>} actions={<>
        <a href={`/api/dokumen/${doc.id}/unduh`} className={buttonVariants({ variant: "default", size: "sm" })}><Download className="size-4" aria-hidden="true" />Unduh</a>
        {canPreview ? <a href={`/api/dokumen/${doc.id}/pratinjau`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}><Eye className="size-4" aria-hidden="true" />Pratinjau</a> : null}
        {canEdit ? <Link href={`/dokumen/${doc.id}/ubah`} className={buttonVariants({ variant: "outline", size: "sm" })}><Pencil className="size-4" aria-hidden="true" />Ubah</Link> : null}
        {canReplace ? <Link href={`/dokumen/${doc.id}/ganti-berkas`} className={buttonVariants({ variant: "outline", size: "sm" })}><FileCog className="size-4" aria-hidden="true" />Ganti Berkas</Link> : null}
      </>} />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card><CardHeader><CardTitle>Metadata</CardTitle></CardHeader><CardContent><dl>
            <Field label="Nomor dokumen" value={doc.documentNumber ?? "—"} />
            <Field label="Kategori" value={doc.category.name} />
            <Field label="Divisi" value={doc.division?.name ?? "—"} />
            <Field label="Jenis dokumen" value={doc.documentType ?? "—"} />
            <Field label="Tanggal dokumen" value={formatDateID(doc.documentDate)} />
            <Field label="Tanggal diterima" value={formatDateID(doc.receivedDate)} />
            <Field label="Pengirim" value={doc.sender ?? "—"} />
            <Field label="Penerima" value={doc.recipient ?? "—"} />
            <Field label="Tag" value={doc.tags ?? "—"} />
            <Field label="Catatan" value={doc.note ?? "—"} />
            <Field label="Deskripsi" value={doc.description ?? "—"} />
          </dl></CardContent></Card>

          <Card><CardHeader><CardTitle>Riwayat Versi</CardTitle><CardDescription>Setiap perubahan metadata/berkas membuat versi baru. Versi terbaru adalah yang aktif.</CardDescription></CardHeader><CardContent className="px-0"><div className="divide-y">
            {doc.versions.map((v) => (<div key={v.id} className="flex items-center justify-between gap-3 px-6 py-3"><div><p className="text-sm font-medium">Versi {v.versionNumber} {v.versionNumber === doc.versions[0]?.versionNumber ? <span className="text-xs text-primary">(terbaru)</span> : null}</p><p className="text-xs text-muted-foreground">{v.changeNote ?? "—"} · {v.createdBy.name} · {formatDateTimeID(v.createdAt)}</p><p className="text-xs text-muted-foreground">{v.originalFileName} ({formatFileSize(v.fileSize)})</p></div></div>))}
            {doc.versions.length === 0 ? <p className="px-6 py-4 text-sm text-muted-foreground">Belum ada riwayat versi.</p> : null}
          </div></CardContent></Card>

          <Card><CardHeader><CardTitle className="flex items-center gap-2"><MessageSquare className="size-4" />Diskusi Review</CardTitle><CardDescription>Thread diskusi antara petugas divisi dan pimpinan.</CardDescription></CardHeader><CardContent className="space-y-4">
            {doc.comments.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada komentar.</p> : <div className="space-y-3">{doc.comments.map((c) => (<div key={c.id} className="rounded-xl border p-3"><p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">{c.author.name}</span> · {formatDateTimeID(c.createdAt)}</p><p className="mt-1 text-sm whitespace-pre-wrap">{c.body}</p></div>))}</div>}
            {isOwnerDiv || can(user.role, PERMISSIONS.DOCUMENT_REVIEW_DECIDE) ? (
              <form action={addReviewCommentFormAction} className="space-y-2"><input type="hidden" name="id" value={doc.id} /><Textarea name="content" rows={3} placeholder="Tulis komentar..." /><Button type="submit" size="sm">Kirim komentar</Button></form>
            ) : null}
          </CardContent></Card>
        </div>

        <div className="space-y-6">
          <Card><CardHeader><CardTitle>Berkas</CardTitle></CardHeader><CardContent><dl>
            <Field label="Nama berkas" value={doc.originalFileName} />
            <Field label="Ukuran" value={formatFileSize(doc.fileSize)} />
            <Field label="Tipe" value={doc.mimeType} />
            <Field label="Diunggah oleh" value={doc.uploadedBy.name} />
            <Field label="Dibuat" value={formatDateTimeID(doc.createdAt)} />
            <Field label="Diperbarui" value={formatDateTimeID(doc.updatedAt)} />
          </dl></CardContent></Card>

          {canSubmitReview ? (
            <Card><CardHeader><CardTitle>Ajukan Review</CardTitle><CardDescription>Kirim dokumen ke pimpinan untuk ditinjau. Dokumen akan terkunci selama review.</CardDescription></CardHeader><CardContent>
              <form action={submitForReviewFormAction}><input type="hidden" name="id" value={doc.id} /><Button type="submit"><Send className="size-4" aria-hidden="true" />Ajukan ke Pimpinan</Button></form>
            </CardContent></Card>
          ) : null}

          {canDecide ? (
            <Card><CardHeader><CardTitle>Keputusan Pimpinan</CardTitle><CardDescription>Setujui, minta revisi, atau tolak dokumen ini. Komentar wajib untuk revisi/tolak.</CardDescription></CardHeader><CardContent>
              <form action={reviewDecisionFormAction} className="space-y-3">
                <input type="hidden" name="id" value={doc.id} />
                <Textarea name="comment" rows={3} placeholder="Komentar (wajib untuk revisi/tolak)..." />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" name="decision" value="approved">Setujui</Button>
                  <Button type="submit" name="decision" value="changes_requested" variant="secondary">Minta Revisi</Button>
                  <Button type="submit" name="decision" value="rejected" variant="destructive">Tolak</Button>
                </div>
              </form>
            </CardContent></Card>
          ) : null}

          {canArchive ? (
            <Card><CardHeader><CardTitle>Status Arsip</CardTitle></CardHeader><CardContent className="space-y-3">
              {doc.status === "active" ? (<ArchiveForm documentId={doc.id} documentTitle={doc.title} action={archiveDocumentAction} />) : (
                <><p className="text-sm text-muted-foreground">Diarsipkan {formatDateTimeID(doc.archivedAt)}{doc.archivedBy ? ` oleh ${doc.archivedBy.name}` : ""}.</p>
                <ConfirmActionButton action={restoreDocumentAction} label="Pulihkan Dokumen" variant="outline" confirmText="Pulihkan dokumen ini ke status aktif?" pendingLabel="Memulihkan..."><input type="hidden" name="id" value={doc.id} />Pulihkan Dokumen</ConfirmActionButton></>
              )}
            </CardContent></Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
