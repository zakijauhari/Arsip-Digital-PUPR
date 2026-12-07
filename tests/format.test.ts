import { describe, expect, it } from "vitest";
import { formatDateID, formatDateTimeID, formatFileSize } from "@/lib/format";

describe("lib/format", () => {
  it("memformat tanggal dalam Bahasa Indonesia", () => {
    expect(formatDateID(new Date(2026, 9, 13))).toBe("13 Oktober 2026");
    expect(formatDateID("2026-03-01T00:00:00.000Z")).toBe("1 Maret 2026");
  });

  it("menampilkan '-' untuk tanggal kosong atau tidak valid", () => {
    expect(formatDateID(null)).toBe("-");
    expect(formatDateID(undefined)).toBe("-");
    expect(formatDateID("")).toBe("-");
    expect(formatDateID("bukan-tanggal")).toBe("-");
  });

  it("memformat tanggal dan waktu", () => {
    const date = new Date(2026, 9, 13, 14, 6);
    expect(formatDateTimeID(date)).toBe("13 Oktober 2026, 14.06");
  });

  it("memformat ukuran berkas", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1572864)).toBe("1,5 MB");
    expect(formatFileSize(10485760)).toBe("10 MB");
    expect(formatFileSize(null)).toBe("-");
    expect(formatFileSize(NaN)).toBe("-");
  });
});