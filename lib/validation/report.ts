import { z } from "zod";
import { dateInput } from "@/lib/validation/common";

/** Filter laporan (prd.md §5.8). */
export const ReportFilterSchema = z.object({
  dateFrom: dateInput("Tanggal awal"),
  dateTo: dateInput("Tanggal akhir"),
  categoryId: z.string().trim().optional().default(""),
  unitName: z.string().trim().optional().default(""),
  status: z.enum(["active", "archived", "all"]).optional().default("all"),
});

export type ReportFilterInput = z.infer<typeof ReportFilterSchema>;
