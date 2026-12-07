import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePermission, getCurrentUser } from "@/lib/dal";
import { PERMISSIONS, ROLE_LABELS, isRole } from "@/lib/roles";
import { getUserById } from "@/server/user-service";
import {
  resetUserPasswordAction,
  setUserActiveAction,
  updateUserAction,
} from "@/features/users/actions";
import { UserForm } from "@/features/users/user-form";
import { ResetPasswordForm } from "@/features/users/reset-password-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { ActiveBadge } from "@/components/status-badge";
import { ConfirmActionButton } from "@/components/confirm-action-button";
import { formatDateTimeID } from "@/lib/format";

export const metadata: Metadata = {
  title: "Kelola Pengguna",
};

export default async function ManageUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.USER_MANAGE);
  const actor = await getCurrentUser();
  const { id } = await params;

  const account = await getUserById(id);
  if (!account) notFound();

  const isSelf = actor?.id === account.id;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/pengguna"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke daftar pengguna
      </Link>

      <PageHeader
        eyebrow="Pengguna"
        title={account.name}
        description={
          <>
            @{account.username} ·{" "}
            {isRole(account.role) ? ROLE_LABELS[account.role] : account.role} · terakhir masuk{" "}
            {formatDateTimeID(account.lastLoginAt)}
          </>
        }
        actions={<ActiveBadge isActive={account.isActive} />}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <p className="micro-label">Akun</p>
            <CardTitle>Data Akun</CardTitle>
            <CardDescription>Perubahan berlaku pada permintaan berikutnya.</CardDescription>
          </CardHeader>
          <CardContent>
            <UserForm
              action={updateUserAction}
              mode="edit"
              values={{
                id: account.id,
                name: account.name,
                username: account.username,
                email: account.email,
                role: account.role,
                isActive: account.isActive,
              }}
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <p className="micro-label">Status</p>
              <CardTitle>Status Akun</CardTitle>
              <CardDescription>
                {isSelf
                  ? "Anda tidak dapat menonaktifkan akun sendiri."
                  : "Akun nonaktif tidak dapat masuk, tetapi datanya tetap tersimpan."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isSelf ? (
                <p className="text-sm text-muted-foreground">
                  Gunakan menu Profil untuk mengubah data akun Anda sendiri.
                </p>
              ) : (
                <ConfirmActionButton
                  action={setUserActiveAction}
                  label={account.isActive ? "Nonaktifkan akun" : "Aktifkan akun"}
                  variant={account.isActive ? "destructive" : "secondary"}
                  confirmText={
                    account.isActive ? `Nonaktifkan akun "${account.name}"?` : undefined
                  }
                >
                  <input type="hidden" name="id" value={account.id} />
                  <input
                    type="hidden"
                    name="isActive"
                    value={account.isActive ? "false" : "true"}
                  />
                </ConfirmActionButton>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <p className="micro-label">Keamanan</p>
              <CardTitle>Reset Kata Sandi</CardTitle>
              <CardDescription>
                Sesi aktif akun ini akan otomatis berakhir setelah kata sandi direset.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResetPasswordForm action={resetUserPasswordAction} userId={account.id} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
