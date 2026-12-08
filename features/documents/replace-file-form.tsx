"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { ALLOWED_UPLOAD_HINT } from "@/lib/config";
import type { FormState } from "@/lib/validation/auth";

type ActionFn = (state: FormState, formData: FormData) => Promise<FormState>;

export function ReplaceFileForm({
  action,
  documentId,
  currentFileName,
}: {
  action: ActionFn;
  documentId: string;
  currentFileName: string;
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={documentId} />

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

      <div className="rounded-xl border bg-muted/40 p-3.5 text-sm">
        <p className="text-muted-foreground">Berkas saat ini</p>
        <p className="font-medium break-all">{currentFileName}</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="file">Berkas pengganti *</Label>
        <Input
          id="file"
          name="file"
          type="file"
          accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png"
          required
          className="h-auto py-1.5"
          aria-invalid={Boolean(state.errors?.file)}
        />
        <p className="text-xs text-muted-foreground">
          {ALLOWED_UPLOAD_HINT} Berkas lama akan dihapus setelah penggantian berhasil.
        </p>
        {state.errors?.file?.map((error) => (
          <p key={error} className="text-sm text-destructive">
            {error}
          </p>
        ))}
      </div>

      <SubmitButton variant="destructive">Ganti berkas</SubmitButton>
    </form>
  );
}
