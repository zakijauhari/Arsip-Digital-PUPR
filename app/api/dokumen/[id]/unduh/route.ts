import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { getCurrentUser } from "@/lib/dal";
import { contentDisposition } from "@/lib/export";
import { PERMISSIONS, can } from "@/lib/roles";
import { readPrivateFile } from "@/lib/storage";
import { getDocumentDetail } from "@/server/document-service";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return new Response("Harus masuk terlebih dahulu.", { status: 401 });
  if (!can(user.role, PERMISSIONS.DOCUMENT_DOWNLOAD)) return new Response("Tidak memiliki izin mengunduh.", { status: 403 });
  const { id } = await params;
  const document = await getDocumentDetail(id, { id: user.id, role: user.role, divisionId: user.divisionId });
  if (!document) return new Response("Dokumen tidak ditemukan.", { status: 404 });
  let buffer: Buffer;
  try { buffer = await readPrivateFile(document.storagePath); } catch { return new Response("Berkas tidak tersedia di penyimpanan.", { status: 404 }); }
  await logActivity({ action: ACTIONS.DOCUMENT_DOWNLOAD, userId: user.id, entityType: "document", entityId: document.id, description: `Mengunduh berkas "${document.title}".`, ipAddress: await getClientIp() });
  return new Response(new Uint8Array(buffer), { status: 200, headers: { "Content-Type": document.mimeType, "Content-Length": String(buffer.byteLength), "Content-Disposition": contentDisposition(document.originalFileName, false), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
