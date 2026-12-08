import Image from "next/image";
import logoPupr from "@/logo/logo-pupr.png";
import { cn } from "cn";

/**
 * Tanda (mark) aplikasi: logo resmi Kementerian PUPR.
 *
 * Logo bersifat dekoratif (`alt=""`) karena selalu ditampilkan berdampingan
 * dengan nama sistem. Latar logo adalah kotak navy (#01037C) yang identik
 * dengan warna rail sidebar, sehingga tepinya menyatu dan emblem emasnya
 * terlihat seolah mengambang. Pada latar terang, logo tampil sebagai lencana
 * navy dengan sudut membulat.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-flex size-10 shrink-0 overflow-hidden rounded-xl", className)}
    >
      <Image
        src={logoPupr}
        alt=""
        loading="eager"
        sizes="40px"
        className="size-full object-contain"
      />
    </span>
  );
}
