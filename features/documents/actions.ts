"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { requirePermission } from "@/lib/dal";
import { serviceResultToFormState } from "@/lib/form-state";
import { PERMISSIONS } from "@/lib/roles";
import { validateUpload } from "@/lib/storage";
import { ArchiveSchema, DocumentMetadataSchema, ReviewActionSchema } from "@/lib/validation/document";
import type { FormState } from "@/lib/validation/auth";
import { archiveDocument, createDocument, replaceDocumentFile, restoreDocument, updateDocumentMetadata, submitForReview, decideReview, addReviewComment } from "@/server/document-service";

function parseMetadata(formData: FormData) {
  return DocumentMetadataSchema.safeParse({
    documentNumber: formData.get("documentNumber") ?? "",
    title: formData.get("title") ?? "",
    categoryId: formData.get("categoryId") ?? "",
    documentType: formData.get("documentType") ?? "",
    documentDate: formData.get("documentDate") ?? "",
    receivedDate: formData.get("receivedDate") ?? "",
    sender: formData.get("sender") ?? "",
    recipient: formData.get("recipient") ?? "",
    description: formData.get("description") ?? "",
    tags: formData.get("tags") ?? "",
    note: formData.get("note") ?? "",
    accessLevel: formData.get("accessLevel") ?? "public",
    submitForReview: formData.get("submitForReview") ?? "",
  });
}

export async function createDocumentAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_CREATE);
  const metadata = parseMetadata(formData);
  if (!metadata.success) return { errors: metadata.error.flatten().fieldErrors };
  const upload = await validateUpload(formData.get("file"));
  if (!upload.ok) return { errors: { file: [upload.message] } };
  const result = await createDocument({ metadata: metadata.data, file: upload.file, actor: { id: user.id, role: user.role, divisionId: user.divisionId } });
  if (!result.ok) return serviceResultToFormState(result);
  await logActivity({ action: ACTIONS.DOCUMENT_CREATE, userId: user.id, entityType: "document", entityId: result.data.id, description: `Menambahkan dokumen "${result.data.title}".`, ipAddress: await getClientIp() });
  if (metadata.data.submitForReview === "1") {
    await logActivity({ action: ACTIONS.DOCUMENT_SUBMIT_REVIEW, userId: user.id, entityType: "document", entityId: result.data.id, description: `Mengajukan review dokumen "${result.data.title}".`, ipAddress: await getClientIp() });
  }
  revalidatePath("/dokumen"); revalidatePath("/dashboard"); revalidatePath("/review");
  redirect(`/dokumen/${result.data.id}?status=created`);
}

export async function updateDocumentAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_EDIT);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };
  const metadata = parseMetadata(formData);
  if (!metadata.success) return { errors: metadata.error.flatten().fieldErrors };
  const changeNote = String(formData.get("changeNote") ?? "").trim() || "Perubahan metadata.";
  const result = await updateDocumentMetadata({ id, metadata: metadata.data, actor: { id: user.id, role: user.role, divisionId: user.divisionId }, changeNote });
  if (!result.ok) return serviceResultToFormState(result);
  await logActivity({ action: ACTIONS.DOCUMENT_UPDATE, userId: user.id, entityType: "document", entityId: id, description: `Mengubah dokumen "${result.data.title}" (versi baru).`, ipAddress: await getClientIp() });
  revalidatePath("/dokumen"); revalidatePath(`/dokumen/${id}`); revalidatePath("/dashboard");
  redirect(`/dokumen/${id}?status=updated`);
}

export async function replaceDocumentFileAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_REPLACE_FILE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };
  const upload = await validateUpload(formData.get("file"));
  if (!upload.ok) return { errors: { file: [upload.message] } };
  const changeNote = String(formData.get("changeNote") ?? "").trim() || "Penggantian berkas.";
  const result = await replaceDocumentFile({ id, file: upload.file, actor: { id: user.id, role: user.role, divisionId: user.divisionId }, changeNote });
  if (!result.ok) return serviceResultToFormState(result);
  await logActivity({ action: ACTIONS.DOCUMENT_REPLACE_FILE, userId: user.id, entityType: "document", entityId: id, description: `Mengganti berkas dokumen (versi baru). Sebelumnya: ${result.data.previousFileName}.`, ipAddress: await getClientIp() });
  revalidatePath(`/dokumen/${id}`); revalidatePath("/dokumen");
  return { ok: true, message: "Berkas diganti dan versi baru tersimpan." };
}

export async function archiveDocumentAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_ARCHIVE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };
  const reason = ArchiveSchema.safeParse({ reason: formData.get("reason") ?? "" });
  if (!reason.success) return { errors: reason.error.flatten().fieldErrors };
  const result = await archiveDocument({ id, actor: { id: user.id, role: user.role, divisionId: user.divisionId }, reason: reason.data.reason });
  if (!result.ok) return serviceResultToFormState(result);
  const note = reason.data.reason ? ` Alasan: ${reason.data.reason}` : "";
  await logActivity({ action: ACTIONS.DOCUMENT_ARCHIVE, userId: user.id, entityType: "document", entityId: id, description: `Mengarsipkan dokumen "${result.data.title}".${note}`, ipAddress: await getClientIp() });
  revalidatePath("/dokumen"); revalidatePath(`/dokumen/${id}`); revalidatePath("/dashboard");
  return { ok: true, message: "Dokumen berhasil diarsipkan." };
}

export async function restoreDocumentAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_ARCHIVE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };
  const result = await restoreDocument({ id, actor: { id: user.id, role: user.role, divisionId: user.divisionId } });
  if (!result.ok) return serviceResultToFormState(result);
  await logActivity({ action: ACTIONS.DOCUMENT_RESTORE, userId: user.id, entityType: "document", entityId: id, description: `Memulihkan dokumen "${result.data.title}" dari arsip.`, ipAddress: await getClientIp() });
  revalidatePath("/dokumen"); revalidatePath(`/dokumen/${id}`); revalidatePath("/dashboard");
  return { ok: true, message: "Dokumen berhasil dipulihkan menjadi aktif." };
}

export async function submitForReviewAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_SUBMIT_REVIEW);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };
  const parsed = ReviewActionSchema.safeParse({ comment: formData.get("comment") ?? "" });
  const result = await submitForReview({ id, actor: { id: user.id, role: user.role, divisionId: user.divisionId }, comment: parsed.success ? parsed.data.comment : "" });
  if (!result.ok) return serviceResultToFormState(result);
  await logActivity({ action: ACTIONS.DOCUMENT_SUBMIT_REVIEW, userId: user.id, entityType: "document", entityId: id, description: `Mengajukan review "${result.data.title}".`, ipAddress: await getClientIp() });
  revalidatePath("/dokumen"); revalidatePath(`/dokumen/${id}`); revalidatePath("/dashboard"); revalidatePath("/review");
  return { ok: true, message: "Dokumen diajukan untuk review pimpinan." };
}

export async function reviewDecisionAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_REVIEW_DECIDE);
  const id = String(formData.get("id") ?? "").trim();
  const decision = String(formData.get("decision") ?? "") as "approved" | "changes_requested" | "rejected";
  if (!id) return { message: "Dokumen tidak dikenali." };
  if (!["approved", "changes_requested", "rejected"].includes(decision)) return { message: "Keputusan tidak valid." };
  const parsed = ReviewActionSchema.safeParse({ comment: formData.get("comment") ?? "" });
  const comment = parsed.success ? parsed.data.comment : "";
  if ((decision === "changes_requested" || decision === "rejected") && !comment) return { message: "Catatan wajib diisi untuk revisi atau penolakan." };
  const result = await decideReview({ id, actor: { id: user.id, role: user.role, divisionId: user.divisionId }, decision, comment });
  if (!result.ok) return serviceResultToFormState(result);
  const action = decision === "approved" ? ACTIONS.DOCUMENT_APPROVE : decision === "rejected" ? ACTIONS.DOCUMENT_REJECT : ACTIONS.DOCUMENT_REQUEST_CHANGES;
  const label = decision === "approved" ? "Menyetujui" : decision === "rejected" ? "Menolak" : "Meminta revisi";
  await logActivity({ action, userId: user.id, entityType: "document", entityId: id, description: `${label} dokumen "${result.data.title}".`, ipAddress: await getClientIp() });
  revalidatePath("/dokumen"); revalidatePath(`/dokumen/${id}`); revalidatePath("/dashboard"); revalidatePath("/review");
  return { ok: true, message: `Keputusan tersimpan: ${label.toLowerCase()}.` };
}

export async function addReviewCommentAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission(PERMISSIONS.DOCUMENT_VIEW);
  const id = String(formData.get("id") ?? "").trim();
  const content = String(formData.get("content") ?? formData.get("body") ?? "").trim();
  if (!id || !content) return { message: "Komentar wajib diisi." };
  const result = await addReviewComment({ id, actor: { id: actor.id, role: actor.role, divisionId: actor.divisionId }, body: content });
  if (!result.ok) return serviceResultToFormState(result);
  await logActivity({ action: ACTIONS.DOCUMENT_COMMENT, userId: actor.id, entityType: "document", entityId: id, description: "Menambah komentar review.", ipAddress: await getClientIp() });
  revalidatePath(`/dokumen/${id}`);
  return { ok: true };
}

// Plain form-action wrappers (for <form action=...> without useActionState)
export async function submitForReviewFormAction(formData: FormData): Promise<void> {
  await submitForReviewAction({} as FormState, formData);
}
export async function reviewDecisionFormAction(formData: FormData): Promise<void> {
  await reviewDecisionAction({} as FormState, formData);
}
export async function addReviewCommentFormAction(formData: FormData): Promise<void> {
  await addReviewCommentAction({} as FormState, formData);
}
