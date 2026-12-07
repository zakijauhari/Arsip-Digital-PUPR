import { cn } from "cn";
import { Badge } from "@/components/ui/badge";

function Dot({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("size-1.5 rounded-full", className)} />;
}

/** Lencana status dokumen (aktif/diarsipkan). */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const archived = status === "archived";
  return (
    <Badge variant={archived ? "secondary" : "default"} className={cn("gap-1.5", className)}>
      <Dot className={archived ? "bg-muted-foreground/70" : "bg-primary-foreground/80"} />
      {archived ? "Diarsipkan" : "Aktif"}
    </Badge>
  );
}

/** Lencana tingkat akses dokumen. */
export function AccessBadge({ accessLevel, className }: { accessLevel: string; className?: string }) {
  const restricted = accessLevel === "restricted";
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5",
        restricted && "border-orange-600/40 text-orange-800 dark:text-orange-300",
        className,
      )}
    >
      <Dot className={restricted ? "bg-orange-600" : "bg-success"} />
      {restricted ? "Terbatas" : "Internal"}
    </Badge>
  );
}

/** Lencana status akun pengguna. */
export function ActiveBadge({ isActive, className }: { isActive: boolean; className?: string }) {
  return (
    <Badge variant={isActive ? "default" : "secondary"} className={cn("gap-1.5", className)}>
      <Dot className={isActive ? "bg-primary-foreground/80" : "bg-muted-foreground/70"} />
      {isActive ? "Aktif" : "Nonaktif"}
    </Badge>
  );
}
