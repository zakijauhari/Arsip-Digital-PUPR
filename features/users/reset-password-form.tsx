"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "@/lib/validation/auth";

type ActionFn = (state: FormState, formData: FormData) => Promise<FormState>;

export function ResetPasswordForm({
  action,
  userId,
}: {
  action: ActionFn;
  userId: string;
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={userId} />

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
        <Label htmlFor="reset-password">Kata sandi baru</Label>
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(state.errors?.password)}
        />
        <p className="text-xs text-muted-foreground">
          Minimal 8 karakter, memuat huruf dan angka. Sesi aktif pengguna ini akan otomatis berakhir.
        </p>
        {state.errors?.password?.map((error) => (
          <p key={error} className="text-sm text-destructive">
            {error}
          </p>
        ))}
      </div>

      <SubmitButton variant="destructive">Reset kata sandi</SubmitButton>
    </form>
  );
}
