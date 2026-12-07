import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";
import { passwordMarker, SESSION_PASSWORD_MARKER_LENGTH } from "@/lib/session-constants";

describe("lib/slug", () => {
  it("membuat slug dari nama kategori", () => {
    expect(slugify("Surat Keputusan (SK)")).toBe("surat-keputusan-sk");
    expect(slugify("  Surat Masuk  ")).toBe("surat-masuk");
    expect(slugify("Manual / Petunjuk Teknis")).toBe("manual-petunjuk-teknis");
  });

  it("menghasilkan slug yang sama untuk nama yang sama setelah normalisasi", () => {
    expect(slugify("Surat Masuk")).toBe(slugify("surat  masuk"));
  });

  it("mengembalikan string kosong bila tidak ada karakter yang bisa dipakai", () => {
    expect(slugify("!!!")).toBe("");
  });
});

describe("lib/session-constants (passwordMarker)", () => {
  it("mengambil potongan hash dengan panjang tetap", () => {
    const marker = passwordMarker("abcdefghijklmnopqrstuvwxyz");
    expect(marker).toBe("abcdefghijklmnop");
    expect(marker).toHaveLength(SESSION_PASSWORD_MARKER_LENGTH);
  });

  it("menghasilkan penanda berbeda untuk hash berbeda", () => {
    expect(passwordMarker("hash-pertama-123456")).not.toBe(
      passwordMarker("hash-kedua-654321"),
    );
  });
});
