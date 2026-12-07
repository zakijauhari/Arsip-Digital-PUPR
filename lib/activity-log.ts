import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ACTIONS, type ActivityAction } from "@/lib/activity-actions";

/**
 * Jenis tindakan yang dicatat di log aktivitas.
 * Jangan pernah mencatat kata sandi, token, atau isi berkas dokumen.
 */
export { ACTIONS };
export type { ActivityAction };

type LogActivityInput = {
  action: ActivityAction | string;
  userId?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  description?: string | null;
  ipAddress?: string | null;
};

/** Ambil alamat IP klien bila tersedia (tanpa menyimpan data berlebihan). */
export async function getClientIp(): Promise<string | null> {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headerList.get("x-real-ip");
}

/**
 * Catat aktivitas penting. Kegagalan pencatatan tidak boleh menggagalkan
 * alur utama, sehingga error ditangkap dan dicatat ke console server.
 */
export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        action: input.action,
        userId: input.userId ?? null,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        description: input.description ?? null,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (error) {
    console.error("Gagal mencatat log aktivitas:", error);
  }
}
