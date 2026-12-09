"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { ACCESS_LEVEL_OPTIONS, ALLOWED_UPLOAD_HINT, DOCUMENT_TYPE_SUGGESTIONS } from "@/lib/config";
import type { FormState } from "@/lib/validation/auth";

type ActionFn = (state: FormState, formData: FormData) => Promise<FormState>;
export type DocumentFormValues = { id?: string; title?: string; documentNumber?: string; categoryId?: string; documentType?: string; documentDate?: string; receivedDate?: string; sender?: string; recipient?: string; description?: string; tags?: string; note?: string; accessLevel?: string; };

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <>{errors.map((error) => <p key={error} className="text-sm text-destructive">{error}</p>)}</>;
}

export function DocumentForm({ action, categories, values, mode, submitLabel = "Simpan", allowSubmitReview = false }: { action: ActionFn; categories: { id: string; name: string; isActive: boolean }[]; values?: DocumentFormValues; mode: "create" | "edit"; submitLabel?: string; allowSubmitReview?: boolean; }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-6">
      {values?.id ? <input type="hidden" name="id" value={values.id} /> : null}
      {state.ok && state.message ? <Alert variant="success"><CheckCircle2 className="size-4" aria-hidden="true" /><AlertDescription>{state.message}</AlertDescription></Alert> : null}
      {!state.ok && state.message ? <Alert variant="destructive"><AlertCircle className="size-4" aria-hidden="true" /><AlertDescription>{state.message}</AlertDescription></Alert> : null}
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">Metadata dokumen</legend>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="title">Judul dokumen *</Label><Input id="title" name="title" defaultValue={values?.title ?? ""} required maxLength={200} aria-invalid={Boolean(state.errors?.title)} /><FieldError errors={state.errors?.title} /></div>
        <div className="space-y-2"><Label htmlFor="documentNumber">Nomor dokumen</Label><Input id="documentNumber" name="documentNumber" defaultValue={values?.documentNumber ?? ""} maxLength={80} placeholder="mis. UM.01/0023/PUPR/2026" /><FieldError errors={state.errors?.documentNumber} /></div>
        <div className="space-y-2"><Label htmlFor="categoryId">Kategori *</Label>
          <Select id="categoryId" name="categoryId" defaultValue={values?.categoryId ?? ""} required aria-invalid={Boolean(state.errors?.categoryId)}>
            <option value="" disabled>Pilih kategori…</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}{category.isActive ? "" : " (nonaktif)"}</option>)}
          </Select><FieldError errors={state.errors?.categoryId} />
        </div>
        <div className="space-y-2"><Label htmlFor="documentType">Jenis dokumen</Label><Input id="documentType" name="documentType" defaultValue={values?.documentType ?? ""} list="document-type-suggestions" maxLength={60} /><datalist id="document-type-suggestions">{DOCUMENT_TYPE_SUGGESTIONS.map((type) => <option key={type} value={type} />)}</datalist><FieldError errors={state.errors?.documentType} /></div>
        <div className="space-y-2"><Label htmlFor="documentDate">Tanggal dokumen</Label><Input id="documentDate" name="documentDate" type="date" defaultValue={values?.documentDate ?? ""} /><FieldError errors={state.errors?.documentDate} /></div>
        <div className="space-y-2"><Label htmlFor="receivedDate">Tanggal diterima</Label><Input id="receivedDate" name="receivedDate" type="date" defaultValue={values?.receivedDate ?? ""} /><FieldError errors={state.errors?.receivedDate} /></div>
        <div className="space-y-2"><Label htmlFor="sender">Pengirim</Label><Input id="sender" name="sender" defaultValue={values?.sender ?? ""} maxLength={160} /><FieldError errors={state.errors?.sender} /></div>
        <div className="space-y-2"><Label htmlFor="recipient">Penerima</Label><Input id="recipient" name="recipient" defaultValue={values?.recipient ?? ""} maxLength={160} /><FieldError errors={state.errors?.recipient} /></div>
        <div className="space-y-2 sm:col-span-2"><Label htmlFor="description">Deskripsi / ringkasan</Label><Textarea id="description" name="description" defaultValue={values?.description ?? ""} maxLength={2000} rows={3} /><FieldError errors={state.errors?.description} /></div>
        <div className="space-y-2"><Label htmlFor="tags">Kata kunci (pisahkan dengan koma)</Label><Input id="tags" name="tags" defaultValue={values?.tags ?? ""} maxLength={300} placeholder="mis. rapat, koordinasi, 2026" /><FieldError errors={state.errors?.tags} /></div>
        <div className="space-y-2"><Label htmlFor="note">Catatan</Label><Input id="note" name="note" defaultValue={values?.note ?? ""} maxLength={500} /><FieldError errors={state.errors?.note} /></div>
        <div className="space-y-2 sm:col-span-2">
          <span className="text-sm font-medium">Tingkat akses</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {ACCESS_LEVEL_OPTIONS.map((option) => (
              <label key={option.value} className="flex cursor-pointer items-start gap-2 rounded-xl border bg-card p-3.5 text-sm transition-colors hover:bg-accent/50">
                <input type="radio" name="accessLevel" value={option.value} defaultChecked={(values?.accessLevel ?? "public") === option.value} className="mt-0.5" />
                <span><span className="block font-medium">{option.label}</span><span className="block text-xs text-muted-foreground">{option.hint}</span></span>
              </label>
            ))}
          </div>
          <FieldError errors={state.errors?.accessLevel} />
        </div>
        {mode === "edit" ? <div className="space-y-2 sm:col-span-2"><Label htmlFor="changeNote">Catatan perubahan (untuk riwayat versi)</Label><Input id="changeNote" name="changeNote" maxLength={300} placeholder="Contoh: perbaiki nomor surat" /></div> : null}
        {mode === "create" ? (
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="file">Berkas dokumen *</Label>
            <Input id="file" name="file" type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" required className="h-auto py-1.5" aria-invalid={Boolean(state.errors?.file)} />
            <p className="text-xs text-muted-foreground">{ALLOWED_UPLOAD_HINT}</p>
            <FieldError errors={state.errors?.file} />
          </div>
        ) : null}
        {allowSubmitReview && mode === "create" ? (
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="submitForReview" value="1" /> Ajukan ke pimpinan untuk review setelah disimpan</label>
        ) : null}
      </fieldset>
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
