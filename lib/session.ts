import "server-only";
import { cookies } from "next/headers";
import { getIronSession, type SessionOptions } from "iron-session";
import { env } from "@/lib/env";
import { isRole } from "@/lib/roles";
import {
  SESSION_COOKIE_NAME,
  type SessionData,
} from "@/lib/session-constants";

export type { SessionData } from "@/lib/session-constants";
export {
  SESSION_COOKIE_NAME,
  passwordMarker,
} from "@/lib/session-constants";

/**
 * Data sesi disimpan di cookie terenkripsi (iron-session).
 * Hanya data minimum yang disimpan; otorisasi sebenarnya tetap dicek di server
 * dengan membaca ulang data pengguna dari database (lihat lib/dal.ts).
 */
const sessionOptions: SessionOptions = {
  password: env.SESSION_SECRET,
  cookieName: SESSION_COOKIE_NAME,
  cookieOptions: {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 jam
  },
};

export async function getSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export async function createSession(data: {
  userId?: string;
  username?: string;
  name?: string;
  role?: string;
  passwordMarker?: string;
}): Promise<void> {
  const session = await getSession();
  session.userId = data.userId;
  session.username = data.username;
  session.name = data.name;
  session.role = isRole(data.role) ? data.role : undefined;
  session.passwordMarker = data.passwordMarker;
  await session.save();
}

export async function destroySession(): Promise<void> {
  const session = await getSession();
  session.destroy();
}
