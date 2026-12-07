import { describe, expect, it } from "vitest";
import { ChangePasswordSchema, LoginSchema } from "@/lib/validation/auth";

describe("lib/validation/auth (LoginSchema)", () => {
  it("menerima kredensial yang valid", () => {
    const result = LoginSchema.safeParse({
      identifier: "admin",
      password: "sandi-rahasia",
    });
    expect(result.success).toBe(true);
  });

  it("menolak field kosong", () => {
    const result = LoginSchema.safeParse({ identifier: "", password: "" });
    expect(result.success).toBe(false);
  });

  it("menormalkan spasi pada identifier", () => {
    const result = LoginSchema.safeParse({
      identifier: "  admin  ",
      password: "x",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.identifier).toBe("admin");
  });
});

describe("lib/validation/auth (ChangePasswordSchema)", () => {
  it("menolak kata sandi baru yang tidak cocok dengan konfirmasi", () => {
    const result = ChangePasswordSchema.safeParse({
      currentPassword: "benar-1",
      newPassword: "Rahasia123",
      confirmPassword: "Beda12345",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.confirmPassword).toBeDefined();
    }
  });

  it("menolak kata sandi baru yang terlalu pendek", () => {
    const result = ChangePasswordSchema.safeParse({
      currentPassword: "benar-1",
      newPassword: "pendek",
      confirmPassword: "pendek",
    });
    expect(result.success).toBe(false);
  });

  it("menolak kata sandi tanpa angka", () => {
    const result = ChangePasswordSchema.safeParse({
      currentPassword: "benar-1",
      newPassword: "tanpaangka",
      confirmPassword: "tanpaangka",
    });
    expect(result.success).toBe(false);
  });

  it("menerima kata sandi baru yang memenuhi syarat", () => {
    const result = ChangePasswordSchema.safeParse({
      currentPassword: "benar-1",
      newPassword: "SandiBaru2026",
      confirmPassword: "SandiBaru2026",
    });
    expect(result.success).toBe(true);
  });
});