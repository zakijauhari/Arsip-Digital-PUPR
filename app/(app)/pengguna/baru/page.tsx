import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePermission } from "@/lib/dal";
import { PERMISSIONS } from "@/lib/roles";
import { createUserAction } from "@/features/users/actions";
import { UserForm } from "@/features/users/user-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Tambah Pengguna",
};

export default async function NewUserPage() {
  await requirePermission(PERMISSIONS.USER_MANAGE);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link
        href="/pengguna"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke daftar pengguna
      </Link>

      <Card>
        <CardHeader>
          <p className="micro-label">Akun</p>
          <CardTitle>Tambah Akun Pengguna</CardTitle>
          <CardDescription>
            Registrasi publik tidak tersedia; akun hanya dapat dibuat oleh Administrator.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserForm action={createUserAction} mode="create" />
        </CardContent>
      </Card>
    </div>
  );
}
