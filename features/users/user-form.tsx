"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/submit-button";
import { ROLE_LABELS, ROLE_VALUES } from "@/lib/roles";
import type { FormState } from "@/lib/validation/auth";

type ActionFn = (state: FormState, formData: FormData) => Promise<FormState>;

export type UserFormValues = {
  id?: string;
  name?: string;
  username?: string;
  email?: string;
  role?: string;
  isActive?: boolean;
};

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <>
      {errors.map((error) => (
        <p key={error} className="text-sm text-destructive">
          {error}
        </p>
      ))}
    </>
  );
}

export function UserForm({
  action,
  mode,
  values,
}: {
  action: ActionFn;
  mode: "create" | "edit";
  values?: UserFormValues;
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      {values?.id ? <input type="hidden" name="id" value={values.id} /> : null}

      {state.ok && state.message ? (
        <Alert variant="success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}
      {!state.ok && state.message ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="user-name">Nama lengkap</Label>
        <Input
          id="user-name"
          name="name"
          defaultValue={values?.name ?? ""}
          required
          maxLength={120}
          aria-invalid={Boolean(state.errors?.name)}
        />
        <FieldError errors={state.errors?.name} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="user-username">Username</Label>
          <Input
            id="user-username"
            name="username"
            defaultValue={values?.username ?? ""}
            required
            maxLength={60}
            autoComplete="off"
            aria-invalid={Boolean(state.errors?.username)}
          />
          <p className="text-xs text-muted-foreground">Huruf kecil, angka, titik, _ dan -.</p>
          <FieldError errors={state.errors?.username} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="user-email">Email</Label>
          <Input
            id="user-email"
            name="email"
            type="email"
            defaultValue={values?.email ?? ""}
            required
            maxLength={160}
            aria-invalid={Boolean(state.errors?.email)}
          />
          <FieldError errors={state.errors?.email} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="user-role">Peran</Label>
          <Select
            id="user-role"
            name="role"
            defaultValue={values?.role ?? "viewer"}
            required
            aria-invalid={Boolean(state.errors?.role)}
          >
            {ROLE_VALUES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </Select>
          <FieldError errors={state.errors?.role} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="user-active">Status akun</Label>
          <Select
            id="user-active"
            name="isActive"
            defaultValue={values?.isActive === false ? "false" : "true"}
          >
            <option value="true">Aktif</option>
            <option value="false">Nonaktif</option>
          </Select>
          <FieldError errors={state.errors?.isActive} />
        </div>
      </div>

      {mode === "create" ? (
        <div className="space-y-2">
          <Label htmlFor="user-password">Kata sandi awal</Label>
          <Input
            id="user-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={Boolean(state.errors?.password)}
          />
          <p className="text-xs text-muted-foreground">
            Minimal 8 karakter, memuat huruf dan angka. Minta pengguna menggantinya setelah masuk.
          </p>
          <FieldError errors={state.errors?.password} />
        </div>
      ) : null}

      <SubmitButton>{mode === "create" ? "Buat akun" : "Simpan perubahan"}</SubmitButton>
    </form>
  );
}
