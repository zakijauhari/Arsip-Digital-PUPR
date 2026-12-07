"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { requirePermission } from "@/lib/dal";
import { serviceResultToFormState } from "@/lib/form-state";
import { PERMISSIONS } from "@/lib/roles";
import { validateUpload } from "@/lib/storage";
import { ArchiveSchema, DocumentMetadataSchema } from "@/lib/validation/document";
import type { FormState } from "@/lib/validation/auth";
import {
  archiveDocument,
  createDocument,
  replaceDocumentFile,
  restoreDocument,
  updateDocumentMetadata,
} from "@/server/document-service";

function parseMetadata(formData: FormData) {
  return DocumentMetadataSchema.safeParse({
    documentNumber: formData.get("documentNumber") ?? "",
    title: formData.get("title") ?? "",
    categoryId: formData.get("categoryId") ?? "",
    documentType: formData.get("documentType") ?? "",
    documentDate: formData.get("documentDate") ?? "",
    receivedDate: formData.get("receivedDate") ?? "",
    unitName: formData.get("unitName") ?? "",
    sender: formData.get("sender") ?? "",
    recipient: formData.get("recipient") ?? "",
    description: formData.get("description") ?? "",
    tags: formData.get("tags") ?? "",
    note: formData.get("note") ?? "",
    accessLevel: formData.get("accessLevel") ?? "internal",
  });
}

export async function createDocumentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_CREATE);

  const metadata = parseMetadata(formData);
  if (!metadata.success) {
    return { errors: metadata.error.flatten().fieldErrors };
  }

  const upload = await validateUpload(formData.get("file"));
  if (!upload.ok) {
    return { errors: { file: [upload.message] } };
  }

  const result = await createDocument({
    metadata: metadata.data,
    file: upload.file,
    actorId: user.id,
  });

  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.DOCUMENT_CREATE,
    userId: user.id,
    entityType: "document",
    entityId: result.data.id,
    description: `Menambahkan dokumen "${result.data.title}".`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/dokumen");
  revalidatePath("/dashboard");
  redirect(`/dokumen/${result.data.id}?status=created`);
}

export async function updateDocumentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_EDIT);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };

  const metadata = parseMetadata(formData);
  if (!metadata.success) {
    return { errors: metadata.error.flatten().fieldErrors };
  }

  const result = await updateDocumentMetadata({ id, metadata: metadata.data });
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.DOCUMENT_UPDATE,
    userId: user.id,
    entityType: "document",
    entityId: id,
    description: `Mengubah metadata dokumen "${result.data.title}".`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/dokumen");
  revalidatePath(`/dokumen/${id}`);
  revalidatePath("/dashboard");
  redirect(`/dokumen/${id}?status=updated`);
}

export async function replaceDocumentFileAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_REPLACE_FILE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };

  const upload = await validateUpload(formData.get("file"));
  if (!upload.ok) {
    return { errors: { file: [upload.message] } };
  }

  const result = await replaceDocumentFile({ id, file: upload.file });
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.DOCUMENT_REPLACE_FILE,
    userId: user.id,
    entityType: "document",
    entityId: id,
    description: `Mengganti berkas dokumen (berkas lama: ${result.data.previousFileName}).`,
    ipAddress: await getClientIp(),
  });

  revalidatePath(`/dokumen/${id}`);
  return { ok: true, message: "Berkas dokumen berhasil diganti." };
}

export async function archiveDocumentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_ARCHIVE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };

  const reason = ArchiveSchema.safeParse({ reason: formData.get("reason") ?? "" });
  if (!reason.success) {
    return { errors: reason.error.flatten().fieldErrors };
  }

  const result = await archiveDocument({ id, actorId: user.id });
  if (!result.ok) return serviceResultToFormState(result);

  const note = reason.data.reason ? ` Alasan: ${reason.data.reason}` : "";
  await logActivity({
    action: ACTIONS.DOCUMENT_ARCHIVE,
    userId: user.id,
    entityType: "document",
    entityId: id,
    description: `Mengarsipkan dokumen "${result.data.title}".${note}`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/dokumen");
  revalidatePath(`/dokumen/${id}`);
  revalidatePath("/dashboard");
  return { ok: true, message: "Dokumen berhasil diarsipkan." };
}

export async function restoreDocumentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePermission(PERMISSIONS.DOCUMENT_ARCHIVE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { message: "Dokumen tidak dikenali." };

  const result = await restoreDocument({ id });
  if (!result.ok) return serviceResultToFormState(result);

  await logActivity({
    action: ACTIONS.DOCUMENT_RESTORE,
    userId: user.id,
    entityType: "document",
    entityId: id,
    description: `Memulihkan dokumen "${result.data.title}" dari arsip.`,
    ipAddress: await getClientIp(),
  });

  revalidatePath("/dokumen");
  revalidatePath(`/dokumen/${id}`);
  revalidatePath("/dashboard");
  return { ok: true, message: "Dokumen berhasil dipulihkan menjadi aktif." };
}
