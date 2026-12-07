"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "@/lib/validation/auth";

type ActionFn = (state: FormState, formData: FormData) => Promise<FormState>;

export function CategoryForm({
  action,
  defaultValues,
  submitLabel = "Simpan",
  hiddenFields,
}: {
  action: ActionFn;
  defaultValues?: { name?: string; description?: string };
  submitLabel?: string;
  hiddenFields?: React.ReactNode;
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      {hiddenFields}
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
        <Label htmlFor="category-name">Nama kategori</Label>
        <Input
          id="category-name"
          name="name"
          defaultValue={defaultValues?.name ?? ""}
          required
          maxLength={80}
          aria-invalid={Boolean(state.errors?.name)}
        />
        {state.errors?.name?.map((error) => (
          <p key={error} className="text-sm text-destructive">
            {error}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="category-description">Deskripsi (opsional)</Label>
        <Textarea
          id="category-description"
          name="description"
          defaultValue={defaultValues?.description ?? ""}
          maxLength={500}
          rows={3}
          aria-invalid={Boolean(state.errors?.description)}
        />
        {state.errors?.description?.map((error) => (
          <p key={error} className="text-sm text-destructive">
            {error}
          </p>
        ))}
      </div>

      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
