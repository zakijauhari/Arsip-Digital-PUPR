import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/dal";
import { visibleNavItems } from "@/lib/navigation";
import { ROLE_LABELS } from "@/lib/roles";

/**
 * Layout seluruh halaman yang membutuhkan autentikasi.
 * Pemeriksaan sesi dilakukan di server; per halaman tetap melakukan
 * pemeriksaan izinnya sendiri (defense in depth).
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const nav = visibleNavItems(user.role);

  return (
    <AppShell
      user={{
        name: user.name,
        username: user.username,
        roleLabel: ROLE_LABELS[user.role],
      }}
      nav={nav}
    >
      {children}
    </AppShell>
  );
}