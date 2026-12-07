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
import { Button } from "@/components/ui/button";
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
    <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
      {!collapsed ? (
        <p className="micro-label px-2 pb-2 text-sidebar-foreground/55">Menu</p>
      ) : null}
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
              "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring",
              collapsed && "justify-center px-2",
              active
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-sidebar-primary transition-opacity",
                active ? "opacity-100" : "opacity-0",
              )}
            />
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 border-b border-sidebar-border px-4 py-4",
        collapsed && "justify-center px-2",
      )}
    >
      <BrandMark />
      {!collapsed && (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
            ArsipDigital-PUPR
          </p>
          <p className="micro-label truncate text-sidebar-foreground/55">Arsip Dokumen</p>
        </div>
      )}
    </div>
  );
}

function LogoutButton({ collapsed }: { collapsed: boolean }) {
  return (
    <form action={logoutAction} className="border-t border-sidebar-border p-3">
      <Button
        type="submit"
        variant="ghost"
        className={cn(
          "w-full justify-start gap-3 text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
          collapsed && "justify-center px-2",
        )}
        title={collapsed ? "Keluar" : undefined}
      >
        <LogOut className="size-4" aria-hidden="true" />
        {!collapsed && <span>Keluar</span>}
      </Button>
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
      {/* Sidebar desktop */}
      <aside
        className={cn(
          "sticky top-0 hidden h-svh shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <Brand collapsed={collapsed} />
        <NavLinks nav={nav} pathname={pathname} collapsed={collapsed} />
        <LogoutButton collapsed={collapsed} />
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className="flex items-center justify-center gap-2 border-t border-sidebar-border py-2.5 text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
          aria-label={collapsed ? "Perluas menu" : "Ciutkan menu"}
        >
          {collapsed ? (
            <ChevronsRight className="size-4" aria-hidden="true" />
          ) : (
            <>
              <ChevronsLeft className="size-4" aria-hidden="true" />
              <span className="micro-label text-current">Ciutkan</span>
            </>
          )}
        </button>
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
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl">
            <div className="flex items-center justify-between">
              <Brand collapsed={false} />
              <button
                type="button"
                aria-label="Tutup menu"
                className="mr-2 rounded-md p-2 text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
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
            <LogoutButton collapsed={false} />
          </div>
        </div>
      )}

      {/* Konten */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-2 text-foreground transition-colors hover:bg-muted md:hidden"
            aria-label="Buka menu"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="micro-label hidden leading-none sm:block">{user.roleLabel}</p>
            <h1 className="truncate text-sm font-semibold tracking-tight">{pageTitle}</h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{user.name}</p>
              <p className="micro-label leading-tight">@{user.username}</p>
            </div>
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary ring-1 ring-primary/20"
            >
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
