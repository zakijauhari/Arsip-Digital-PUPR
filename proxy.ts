import { NextResponse, type NextRequest } from "next/server";
import { unsealData } from "iron-session";
import { env } from "@/lib/env";
import {
  SESSION_COOKIE_NAME,
  type SessionData,
} from "@/lib/session-constants";

/**
 * Proxy (dulu bernama Middleware di Next.js <= 15) hanya melakukan pemeriksaan
 * OPTIMISTIS: memastikan pengguna yang belum masuk diarahkan ke halaman login.
 * Otorisasi sebenarnya tetap dilakukan di server pada setiap halaman/aksi
 * (lihat lib/dal.ts). Jangan mengandalkan proxy sebagai satu-satunya proteksi.
 */
const PUBLIC_PATHS = ["/login", "/forbidden"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const sealed = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  let isAuthenticated = false;
  if (sealed) {
    try {
      const data = await unsealData<SessionData>(sealed, {
        password: env.SESSION_SECRET,
      });
      isAuthenticated = Boolean(data?.userId);
    } catch {
      isAuthenticated = false;
    }
  }

  if (!isAuthenticated && !isPublicPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthenticated && pathname === "/login") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Jalankan pada semua rute kecuali aset statis dan file Next internal.
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
