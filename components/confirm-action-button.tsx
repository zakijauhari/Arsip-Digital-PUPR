"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/validation/auth";

type ActionFn = (state: FormState, formData: FormData) => Promise<FormState>;

/**
 * Tombol yang menjalankan Server Action dengan konfirmasi opsional.
 * Field tersembunyi (mis. `id`) diberikan sebagai `children`.
 */
export function ConfirmActionButton({
  action,
  label,
  pendingLabel = "Memproses…",
  confirmText,
  variant,
  size,
  className,
  formClassName,
  children,
}: {
  action: ActionFn;
  label: string;
  pendingLabel?: string;
  confirmText?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  className?: string;
  formClassName?: string;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className={formClassName}>
      {children}
      <Button
        type="submit"
        variant={variant}
        size={size}
        className={className}
        disabled={pending}
        onClick={(event) => {
          if (confirmText && !window.confirm(confirmText)) {
            event.preventDefault();
          }
        }}
      >
        {pending ? pendingLabel : label}
      </Button>
      {state.message && !state.ok ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {state.message}
        </p>
      ) : null}
      {state.ok && state.message ? (
        <p role="status" className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
