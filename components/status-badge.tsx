import { cn } from "cn";
import { Badge } from "@/components/ui/badge";

function Dot({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("size-1.5 rounded-full", className)} />;
}

const ACTIVE = "border-transparent bg-success/12 text-[oklch(0.4_0.1_160)] dark:text-success";
const MUTED = "border-transparent bg-muted text-muted-foreground";

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const archived = status === "archived";
  return (
    <Badge variant="outline" className={cn("gap-1.5", archived ? MUTED : ACTIVE, className)}>
      <Dot className={archived ? "bg-muted-foreground/60" : "bg-success"} />
      {archived ? "Diarsipkan" : "Aktif"}
    </Badge>
  );
}

export function AccessBadge({ accessLevel, className }: { accessLevel: string; className?: string }) {
  const isDivision = accessLevel === "division" || accessLevel === "restricted";
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 border-transparent",
        isDivision ? "bg-orange-500/12 text-orange-800 dark:text-orange-300" : "bg-primary/8 text-primary",
        className,
      )}
    >
      <Dot className={isDivision ? "bg-orange-600" : "bg-primary/70"} />
      {isDivision ? "Divisi" : "Publik"}
    </Badge>
  );
}

export function ReviewBadge({ status, className }: { status: string; className?: string }) {
  const map: Record<string, { label: string; cls: string; dot: string }> = {
    none: { label: "Tanpa review", cls: MUTED, dot: "bg-muted-foreground/60" },
    draft: { label: "Draf", cls: "border-transparent bg-slate-500/10 text-slate-700 dark:text-slate-300", dot: "bg-slate-500" },
    in_review: { label: "Menunggu review", cls: "border-transparent bg-amber-500/12 text-amber-800 dark:text-amber-300", dot: "bg-amber-500" },
    changes_requested: { label: "Perlu revisi", cls: "border-transparent bg-orange-500/12 text-orange-800 dark:text-orange-300", dot: "bg-orange-600" },
    approved: { label: "Disetujui", cls: ACTIVE, dot: "bg-success" },
    rejected: { label: "Ditolak", cls: "border-transparent bg-red-500/12 text-red-800 dark:text-red-300", dot: "bg-red-600" },
  };
  const item = map[status] ?? { label: status, cls: MUTED, dot: "bg-muted-foreground/60" };
  return (
    <Badge variant="outline" className={cn("gap-1.5", item.cls, className)}>
      <Dot className={item.dot} />
      {item.label}
    </Badge>
  );
}

export function ActiveBadge({ isActive, className }: { isActive: boolean; className?: string }) {
  return (
    <Badge variant="outline" className={cn("gap-1.5", isActive ? ACTIVE : MUTED, className)}>
      <Dot className={isActive ? "bg-success" : "bg-muted-foreground/60"} />
      {isActive ? "Aktif" : "Nonaktif"}
    </Badge>
  );
}
