"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Tags,
  UserCircle,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { BrandMark } from "@/components/brand-mark";
import { logoutAction } from "@/features/auth/actions";
import type { NavIcon, NavItem } from "@/lib/navigation";

const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  documents: FileText,
  categories: Tags,
  reports: BarChart3,
  users: Users,
  logs: ScrollText,
  profile: UserCircle,
};

export type AppShellUser = {
  name: string;
  username: string;
  roleLabel: string;
};

function activeItemFor(pathname: string, nav: NavItem[]): NavItem | undefined {
  return nav
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

function NavLinks({
  nav,
  pathname,
  collapsed,
  onNavigate,
}: {
  nav: NavItem[];
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2">
      {nav.map((item) => {
        const Icon = NAV_ICONS[item.icon];
        const active = activeItemFor(pathname, nav)?.href === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring",
              collapsed && "justify-center px-0",
              active
                ? "bg-sidebar-accent font-semibold text-white"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-white",
            )}
          >
            <Icon
              className={cn(
                "size-[1.125rem] shrink-0 transition-colors",
                active ? "text-sidebar-primary" : "text-sidebar-foreground/60 group-hover:text-white",
              )}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={cn("flex items-center gap-3 px-5 pt-5 pb-4", collapsed && "justify-center px-0")}>
      <BrandMark />
      {!collapsed && (
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-white">ArsipDigital-PUPR</p>
          <p className="truncate text-xs text-sidebar-foreground/60">Arsip Dokumen</p>
        </div>
      )}
    </div>
  );
}

function LogoutButton({ collapsed }: { collapsed: boolean }) {
  return (
    <form action={logoutAction} className="px-3 pb-1">
      <button
        type="submit"
        title={collapsed ? "Keluar" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-sidebar-foreground/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring",
          collapsed && "justify-center px-0",
        )}
      >
        <LogOut className="size-[1.125rem] shrink-0" aria-hidden="true" />
        {!collapsed && <span>Keluar</span>}
      </button>
    </form>
  );
}

export function AppShell({
  user,
  nav,
  children,
}: {
  user: AppShellUser;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentItem = activeItemFor(pathname, nav);
  const pageTitle = currentItem?.label ?? "ArsipDigital-PUPR";

  return (
    <div className="flex min-h-svh w-full bg-background">
      {/* Sidebar desktop: panel navy melayang dengan sudut membulat. */}
      <aside
        className={cn(
          "sticky top-3 m-3 mr-0 hidden h-[calc(100svh-1.5rem)] shrink-0 flex-col overflow-hidden rounded-3xl bg-sidebar text-sidebar-foreground shadow-xl shadow-sidebar/25 transition-[width] duration-200 motion-reduce:transition-none md:flex",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        <Brand collapsed={collapsed} />
        <NavLinks nav={nav} pathname={pathname} collapsed={collapsed} />
        <div className="mt-2 border-t border-sidebar-border pt-2">
          <LogoutButton collapsed={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className={cn(
              "mx-3 mb-3 flex w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl px-3 py-2 text-xs text-sidebar-foreground/55 transition-colors hover:bg-white/10 hover:text-white",
              collapsed && "justify-center px-0",
            )}
            aria-label={collapsed ? "Perluas menu" : "Ciutkan menu"}
          >
            {collapsed ? (
              <ChevronsRight className="size-4" aria-hidden="true" />
            ) : (
              <>
                <ChevronsLeft className="size-4" aria-hidden="true" />
                <span>Ciutkan menu</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Drawer mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-2 left-2 flex w-72 max-w-[85%] flex-col overflow-hidden rounded-3xl bg-sidebar text-sidebar-foreground shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand collapsed={false} />
              <button
                type="button"
                aria-label="Tutup menu"
                className="mr-3 rounded-xl p-2 text-sidebar-foreground/70 hover:bg-white/10 hover:text-white"
                onClick={() => setMobileOpen(false)}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <NavLinks
              nav={nav}
              pathname={pathname}
              collapsed={false}
              onNavigate={() => setMobileOpen(false)}
            />
            <div className="border-t border-sidebar-border py-2">
              <LogoutButton collapsed={false} />
            </div>
          </div>
        </div>
      )}

      {/* Konten */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 bg-background/80 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-xl p-2 text-foreground transition-colors hover:bg-muted md:hidden"
            aria-label="Buka menu"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <h1 className="min-w-0 truncate text-base font-bold tracking-tight">{pageTitle}</h1>
          <div className="ml-auto flex items-center gap-2.5 rounded-full bg-card py-1 pr-1 pl-1 shadow-sm ring-1 ring-border sm:pl-4">
            <div className="hidden text-right sm:block">
              <p className="text-[0.8125rem] leading-tight font-semibold">{user.name}</p>
              <p className="text-xs leading-tight text-muted-foreground">{user.roleLabel}</p>
            </div>
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
            >
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-2 pb-10 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
