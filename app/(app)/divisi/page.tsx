import type { Metadata } from "next";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { createDivisionAction, toggleDivisionAction } from "@/features/divisions/actions";
import { DivisionCreateForm } from "@/features/divisions/division-form";

export const metadata: Metadata = { title: "Divisi" };

export default async function DivisionPage() {
  await requirePermission(PERMISSIONS.DIVISION_MANAGE);
  const divisions = await prisma.division.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { users: true, documents: true } } } });
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Master Data" title="Kelola" accent="Divisi" description="Divisi adalah unit kerja tetap. Dokumen petugas otomatis mengikuti divisinya." />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader><CardTitle>Daftar Divisi</CardTitle><CardDescription>{divisions.length} divisi.</CardDescription></CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead>Petugas</TableHead><TableHead>Dokumen</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
              <TableBody>{divisions.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell className="tabular-nums">{d._count.users}</TableCell>
                  <TableCell className="tabular-nums">{d._count.documents}</TableCell>
                  <TableCell><Badge variant={d.isActive ? "default" : "secondary"}>{d.isActive ? "Aktif" : "Nonaktif"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <form action={toggleDivisionAction}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="isActive" value={d.isActive ? "false" : "true"} /><button className="text-sm underline underline-offset-2">{d.isActive ? "Nonaktifkan" : "Aktifkan"}</button></form>
                  </TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card className="self-start"><CardHeader><CardTitle>Tambah Divisi</CardTitle><CardDescription>Nama divisi harus unik.</CardDescription></CardHeader><CardContent><DivisionCreateForm action={createDivisionAction} /></CardContent></Card>
      </div>
    </div>
  );
}
