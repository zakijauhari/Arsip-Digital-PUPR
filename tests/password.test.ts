import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";

describe("lib/password (Argon2id)", () => {
  it("memverifikasi kata sandi yang benar", async () => {
    const hash = await hashPassword("SandiRahasia#2026");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    await expect(verifyPassword(hash, "SandiRahasia#2026")).resolves.toBe(true);
  });

  it("menolak kata sandi yang salah", async () => {
    const hash = await hashPassword("SandiRahasia#2026");
    await expect(verifyPassword(hash, "salah")).resolves.toBe(false);
  });

  it("menghasilkan hash berbeda untuk teks yang sama (salt acak)", async () => {
    const a = await hashPassword("SandiSama123");
    const b = await hashPassword("SandiSama123");
    expect(a).not.toBe(b);
  });

  it("tidak melempar saat hash tidak valid", async () => {
    await expect(verifyPassword("bukan-hash", "apa saja")).resolves.toBe(false);
  });
});