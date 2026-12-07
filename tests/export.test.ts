import { describe, expect, it } from "vitest";
import {
  buildCsv,
  contentDisposition,
  escapeCsvField,
  exportFileName,
  sanitizeCsvValue,
} from "@/lib/export";

describe("lib/export (sanitizeCsvValue)", () => {
  it("memberi awalan apostrof pada nilai berpotensi formula", () => {
    expect(sanitizeCsvValue("=1+1")).toBe("'=1+1");
    expect(sanitizeCsvValue("+cmd")).toBe("'+cmd");
    expect(sanitizeCsvValue("-2+3")).toBe("'-2+3");
    expect(sanitizeCsvValue("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("tidak mengubah nilai biasa dan angka", () => {
    expect(sanitizeCsvValue("Surat Masuk")).toBe("Surat Masuk");
    expect(sanitizeCsvValue(42)).toBe("42");
    expect(sanitizeCsvValue(-1)).toBe("-1");
    expect(sanitizeCsvValue(null)).toBe("");
  });

  it("membuang karakter kontrol", () => {
    expect(sanitizeCsvValue("a\u0000b")).toBe("ab");
  });
});

describe("lib/export (escapeCsvField)", () => {
  it("mengapit nilai yang memuat koma, kutip, atau baris baru", () => {
    expect(escapeCsvField("a,b")).toBe('"a,b"');
    expect(escapeCsvField('a"b')).toBe('"a""b"');
    expect(escapeCsvField("a\nb")).toBe('"a\nb"');
    expect(escapeCsvField("sederhana")).toBe("sederhana");
  });
});

describe("lib/export (buildCsv)", () => {
  it("menambahkan BOM dan baris header", () => {
    const csv = buildCsv(["A", "B"], [[1, "x"]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("A,B");
    expect(csv).toContain("1,x");
  });

  it("menetralkan formula pada sel", () => {
    const csv = buildCsv(["Judul"], [["=HYPERLINK(1)"]]);
    expect(csv).toContain("'=HYPERLINK(1)");
  });
});

describe("lib/export (exportFileName)", () => {
  it("membuat nama berkas aman dengan cap tanggal", () => {
    const name = exportFileName("Laporan Arsip", "csv");
    expect(name).toMatch(/^laporan-arsip-\d{8}\.csv$/);
  });
});

describe("lib/export (contentDisposition)", () => {
  it("menyertakan filename dan fallback UTF-8", () => {
    const header = contentDisposition("unduh.pdf");
    expect(header).toContain("attachment");
    expect(header).toContain('filename="unduh.pdf"');
    expect(header).toContain("filename*=UTF-8''");
  });

  it("mengubah mode menjadi inline untuk pratinjau", () => {
    expect(contentDisposition("lihat.pdf", true)).toContain("inline");
  });

  it("membuang pemisah path dari nama berkas", () => {
    const header = contentDisposition("UM.01/0023/PUPR/2026.pdf");
    expect(header).not.toContain("/0023/");
    expect(header).toContain("UM.01_0023_PUPR_2026.pdf");
  });
});
