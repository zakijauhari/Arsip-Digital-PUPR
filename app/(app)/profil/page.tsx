import type { Metadata } from "next";
import { requireUser } from "@/lib/dal";
import { ROLE_LABELS } from "@/lib/roles";
import { formatDateTimeID } from "@/lib/format";
import { ChangePasswordForm } from "./change-password-form";
import { ProfileForm } from "./profile-form";
import { updateProfileAction } from "@/features/profile/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Profil",
};

export default async function ProfilePage() {
  const user = await requireUser();

  const fields = [
    { label: "Nama pengguna", value: `@${user.username}` },
    { label: "Peran", value: ROLE_LABELS[user.role] },
    { label: "Terakhir masuk", value: formatDateTimeID(user.lastLoginAt) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Akun"
        title="Profil"
        accent="Saya"
        description="Kelola data akun dan kata sandi Anda."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informasi Akun</CardTitle>
            <CardDescription>Data profil Anda yang tersimpan di server.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              {fields.map((field) => (
                <div key={field.label} className="flex justify-between gap-4 border-b pb-2 last:border-0">
                  <dt className="text-sm text-muted-foreground">{field.label}</dt>
                  <dd className="text-right text-sm font-medium">{field.value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ubah Profil</CardTitle>
            <CardDescription>Perbarui nama dan email akun Anda.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm
              action={updateProfileAction}
              defaultValues={{ name: user.name, email: user.email }}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Ubah Kata Sandi</CardTitle>
            <CardDescription>
              Gunakan minimal 8 karakter dengan campuran huruf dan angka.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-w-xl">
            <ChangePasswordForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
