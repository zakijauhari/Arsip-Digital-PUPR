"use client";
import { useActionState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "@/lib/validation/auth";
type ActionFn = (state: FormState, formData: FormData) => Promise<FormState>;
export function DivisionCreateForm({ action }: { action: ActionFn }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-4">
      {!state.ok && state.message ? <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert> : null}
      {state.ok && state.message ? <Alert variant="success"><AlertDescription>{state.message}</AlertDescription></Alert> : null}
      <div className="space-y-2"><Label htmlFor="div-name">Nama divisi</Label><Input id="div-name" name="name" required maxLength={120} placeholder="Contoh: Sekretariat" /></div>
      <SubmitButton>Tambah divisi</SubmitButton>
    </form>
  );
}
