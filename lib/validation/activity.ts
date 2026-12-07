import { z } from "zod";
import { dateInput } from "@/lib/validation/common";

/** Filter log aktivitas (prd.md §5.9). */
export const ActivityLogFilterSchema = z.object({
  q: z.string().trim().optional().default(""),
  action: z.string().trim().optional().default("all"),
  dateFrom: dateInput("Tanggal awal"),
  dateTo: dateInput("Tanggal akhir"),
  page: z.coerce.number().int().min(1).optional().default(1),
  perPage: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export type ActivityLogFilterInput = z.infer<typeof ActivityLogFilterSchema>;
