/**
 * Normalisasi teks menjadi slug yang aman dipakai sebagai nilai unik.
 * Murni (tanpa dependensi server) agar mudah diuji.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}
