import { z } from "zod";
import { dateInput } from "@/lib/validation/common";

export const ReportFilterSchema = z.object({
  categoryId: z.string().trim().optional().default(""),
  divisionId: z.string().trim().optional().default(""),
  status: z.enum(["all", "active", "archived"]).optional().default("all"),
  reviewStatus: z.enum(["all", "none", "draft", "in_review", "changes_requested", "approved", "rejected"]).optional().default("all"),
  year: z.string().trim().optional().default("").refine((v) => v === "" || /^\d{4}$/.test(v), { error: "Tahun tidak valid." }),
  dateFrom: dateInput("Tanggal awal"),
  dateTo: dateInput("Tanggal akhir"),
});
export type ReportFilterInput = z.infer<typeof ReportFilterSchema>;
