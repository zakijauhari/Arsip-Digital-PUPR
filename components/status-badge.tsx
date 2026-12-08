import { cn } from "cn";
import { Badge } from "@/components/ui/badge";

function Dot({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("size-1.5 rounded-full", className)} />;
}

/* Lencana lembut: latar tipis + teks gelap, bukan blok warna penuh. */
const ACTIVE =
  "border-transparent bg-success/12 text-[oklch(0.4_0.1_160)] dark:text-success";
const MUTED = "border-transparent bg-muted text-muted-foreground";

/** Lencana status dokumen (aktif/diarsipkan). */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const archived = status === "archived";
  return (
    <Badge variant="outline" className={cn("gap-1.5", archived ? MUTED : ACTIVE, className)}>
      <Dot className={archived ? "bg-muted-foreground/60" : "bg-success"} />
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
        "gap-1.5 border-transparent",
        restricted
          ? "bg-orange-500/12 text-orange-800 dark:text-orange-300"
          : "bg-primary/8 text-primary",
        className,
      )}
    >
      <Dot className={restricted ? "bg-orange-600" : "bg-primary/70"} />
      {restricted ? "Terbatas" : "Internal"}
    </Badge>
  );
}

/** Lencana status akun pengguna. */
export function ActiveBadge({ isActive, className }: { isActive: boolean; className?: string }) {
  return (
    <Badge variant="outline" className={cn("gap-1.5", isActive ? ACTIVE : MUTED, className)}>
      <Dot className={isActive ? "bg-success" : "bg-muted-foreground/60"} />
      {isActive ? "Aktif" : "Nonaktif"}
    </Badge>
  );
}
