"use client";

import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "@/features/auth/actions";
import type { FormState } from "@/lib/validation/auth";

const initialState: FormState = {};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-6">
        <p className="micro-label">Autentikasi</p>
        <h2 className="mt-2 text-lg font-semibold tracking-tight">
          Masuk ke <span className="text-primary">akun</span> Anda
        </h2>
      </div>

      {state.message && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertTitle>Gagal masuk</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="identifier">Username atau email</Label>
          <Input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder="mis. admin"
            required
            autoFocus
            aria-invalid={Boolean(state.errors?.identifier)}
          />
          {state.errors?.identifier?.map((error) => (
            <p key={error} className="text-sm text-destructive">
              {error}
            </p>
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Kata sandi</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={Boolean(state.errors?.password)}
          />
          {state.errors?.password?.map((error) => (
            <p key={error} className="text-sm text-destructive">
              {error}
            </p>
          ))}
        </div>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Memproses…" : "Masuk"}
        </Button>
      </div>
    </form>
  );
}