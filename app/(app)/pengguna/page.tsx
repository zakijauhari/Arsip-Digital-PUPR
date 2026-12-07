import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS, ROLE_LABELS, ROLE_VALUES, isRole } from "@/lib/roles";
import { listUsers } from "@/server/user-service";
import { UserFilterSchema } from "@/lib/validation/user";
import { PAGE_SIZES } from "@/lib/config";
import { formatDateTimeID } from "@/lib/format";
import { firstParam, type SearchParams } from "@/lib/search-params";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { ActiveBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Manajemen Pengguna",
};

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission(PERMISSIONS.USER_MANAGE);
  const params = await searchParams;

  const parsed = UserFilterSchema.safeParse({
    q: firstParam(params.q),
    role: firstParam(params.role) || "all",
    status: firstParam(params.status) || "all",
    page: firstParam(params.page) || "1",
    perPage: firstParam(params.perPage) || "10",
  });
  const filter = parsed.success ? parsed.data : UserFilterSchema.parse({});

  const result = await listUsers(filter);

  const queryParams: Record<string, string> = {
    q: filter.q,
    role: filter.role,
    status: filter.status,
    perPage: String(filter.perPage),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administrasi"
        title="Kelola"
        accent="Pengguna"
        description="Buat akun dan atur peran. Minimal satu administrator aktif harus selalu tersedia."
        actions={
          <Link href="/pengguna/baru" className={buttonVariants()}>
            <Plus className="size-4" aria-hidden="true" />
            Tambah Pengguna
          </Link>
        }
      />

      <Card>
        <CardContent>
          <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2 lg:col-span-2">
              <Label htmlFor="q">Pencarian</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="q"
                  name="q"
                  defaultValue={filter.q}
                  placeholder="Nama, username, atau email…"
                  className="pl-8"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Peran</Label>
              <Select id="role" name="role" defaultValue={filter.role}>
                <option value="all">Semua peran</option>
                {ROLE_VALUES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select id="status" name="status" defaultValue={filter.status}>
                <option value="all">Semua status</option>
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="perPage">Baris per halaman</Label>
              <Select id="perPage" name="perPage" defaultValue={String(filter.perPage)}>
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={String(size)}>
                    {size}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-end gap-2">
              <Button type="submit">Terapkan</Button>
              <Link href="/pengguna" className={buttonVariants({ variant: "ghost" })}>
                Reset
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Menampilkan {result.items.length} dari {result.total} akun.
        </p>

        {result.total === 0 ? (
          <EmptyState title="Tidak ada akun ditemukan" description="Ubah filter pencarian." />
        ) : (
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Peran</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Terakhir masuk</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.items.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className="font-medium">{account.name}</TableCell>
                    <TableCell className="font-mono text-xs">@{account.username}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{account.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {isRole(account.role) ? ROLE_LABELS[account.role] : account.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <ActiveBadge isActive={account.isActive} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDateTimeID(account.lastLoginAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/pengguna/${account.id}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        Kelola
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <Pagination
          basePath="/pengguna"
          params={queryParams}
          page={result.page}
          pageCount={result.pageCount}
        />
      </div>
    </div>
  );
}
