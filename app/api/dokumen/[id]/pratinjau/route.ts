import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { PREVIEWABLE_MIME_TYPES } from "@/lib/config";
import { getCurrentUser } from "@/lib/dal";
import { contentDisposition } from "@/lib/export";
import { PERMISSIONS, can } from "@/lib/roles";
import { readPrivateFile } from "@/lib/storage";
import { getDocumentDetail } from "@/server/document-service";

/**
 * Pratinjau berkas dokumen (prd.md §5.5). Hanya PDF dan gambar yang
 * ditampilkan inline; format lain diarahkan ke unduhan. Otorisasi tetap
 * diperiksa di server.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Harus masuk terlebih dahulu.", { status: 401 });
  }
  if (!can(user.role, PERMISSIONS.DOCUMENT_VIEW)) {
    return new Response("Tidak memiliki izin melihat dokumen.", { status: 403 });
  }

  const { id } = await params;
  const document = await getDocumentDetail(id);
  if (!document) {
    return new Response("Dokumen tidak ditemukan.", { status: 404 });
  }

  if (!PREVIEWABLE_MIME_TYPES.includes(document.mimeType)) {
    return new Response(
      "Jenis berkas ini tidak dapat dipratinjau. Silakan unduh berkas.",
      { status: 415 },
    );
  }

  let buffer: Buffer;
  try {
    buffer = await readPrivateFile(document.storagePath);
  } catch {
    return new Response("Berkas tidak tersedia di penyimpanan.", { status: 404 });
  }

  await logActivity({
    action: ACTIONS.DOCUMENT_PREVIEW,
    userId: user.id,
    entityType: "document",
    entityId: document.id,
    description: `Mempratinjau berkas "${document.title}".`,
    ipAddress: await getClientIp(),
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": document.mimeType,
      "Content-Length": String(buffer.byteLength),
      "Content-Disposition": contentDisposition(document.originalFileName, true),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
