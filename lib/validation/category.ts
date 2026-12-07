import { z } from "zod";

/** Validasi kategori dokumen (prd.md §5.6). */
export const CategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, { error: "Nama kategori minimal 3 karakter." })
    .max(80, { error: "Nama kategori maksimal 80 karakter." }),
  description: z
    .string()
    .trim()
    .max(500, { error: "Deskripsi maksimal 500 karakter." })
    .optional()
    .default(""),
});

export type CategoryInput = z.infer<typeof CategorySchema>;
