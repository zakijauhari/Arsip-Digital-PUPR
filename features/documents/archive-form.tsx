"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/validation/auth";

type ActionFn = (state: FormState, formData: FormData) => Promise<FormState>;

export function ArchiveForm({
  action,
  documentId,
  documentTitle,
}: {
  action: ActionFn;
  documentId: string;
  documentTitle: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-2xl border bg-card p-4"
      onSubmit={(event) => {
        if (!window.confirm(`Arsipkan dokumen "${documentTitle}"?`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={documentId} />
      <div className="flex items-start gap-2">
        <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <X className="size-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-medium">Arsipkan dokumen</p>
          <p className="text-xs text-muted-foreground">
            Dokumen tetap tersimpan dan dapat dipulihkan kembali.
          </p>
        </div>
      </div>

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
        <Label htmlFor="archive-reason">Alasan (opsional)</Label>
        <Input id="archive-reason" name="reason" maxLength={300} placeholder="mis. dokumen sudah tidak aktif" />
        {state.errors?.reason?.map((error) => (
          <p key={error} className="text-sm text-destructive">
            {error}
          </p>
        ))}
      </div>

      <Button type="submit" variant="destructive" disabled={pending}>
        {pending ? "Memproses…" : "Arsipkan"}
      </Button>
    </form>
  );
}
