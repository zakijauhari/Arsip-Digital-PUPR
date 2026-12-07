import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { XLSX_MIME, buildXlsx } from "@/lib/xlsx";

/**
 * Membaca ulang arsip ZIP (tanpa dependensi) untuk memverifikasi struktur
 * XLSX yang dihasilkan. Header lokal kita tidak memakai data descriptor,
 * jadi ukuran terkompresi pada header dapat dipercaya.
 */
function readZipEntries(buffer: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= buffer.length && buffer.readUInt32LE(offset) === 0x04034b50) {
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const nameLength = buffer.readUInt16LE(offset + 26);
    const extraLength = buffer.readUInt16LE(offset + 28);
    const name = buffer.toString("utf8", offset + 30, offset + 30 + nameLength);
    const dataStart = offset + 30 + nameLength + extraLength;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
    entries.set(name, inflateRawSync(compressed));
    offset = dataStart + compressedSize;
  }
  return entries;
}

describe("lib/xlsx", () => {
  it("menyusun arsip ZIP dengan signature dan penanda akhir yang benar", () => {
    const buffer = buildXlsx([{ name: "Lembar", rows: [["A"], [1]] }]);
    expect(buffer.readUInt32LE(0)).toBe(0x04034b50);
    expect(buffer.readUInt32LE(buffer.length - 22)).toBe(0x06054b50);
  });

  it("memuat seluruh part XML yang diperlukan", () => {
    const buffer = buildXlsx([
      { name: "Ringkasan", rows: [["Total"], [3]] },
      { name: "Daftar", rows: [["Judul"], ["Surat"]] },
    ]);
    const entries = readZipEntries(buffer);
    for (const part of [
      "[Content_Types].xml",
      "_rels/.rels",
      "xl/workbook.xml",
      "xl/_rels/workbook.xml.rels",
      "xl/styles.xml",
      "xl/worksheets/sheet1.xml",
      "xl/worksheets/sheet2.xml",
    ]) {
      expect(entries.has(part)).toBe(true);
    }
    const workbook = entries.get("xl/workbook.xml")!.toString("utf8");
    expect(workbook).toContain('name="Ringkasan"');
    expect(workbook).toContain('name="Daftar"');
  });

  it("menulis teks sebagai inline string, bukan rumus", () => {
    const buffer = buildXlsx([
      { name: "S", rows: [["Judul"], ["=SUM(A1)"]] },
    ]);
    const sheet = readZipEntries(buffer).get("xl/worksheets/sheet1.xml")!.toString("utf8");
    expect(sheet).toContain('t="inlineStr"');
    expect(sheet).not.toContain("<f>");
    expect(sheet).toContain("=SUM(A1)");
  });

  it("menulis angka sebagai nilai numerik", () => {
    const buffer = buildXlsx([{ name: "S", rows: [["Jumlah"], [42]] }]);
    const sheet = readZipEntries(buffer).get("xl/worksheets/sheet1.xml")!.toString("utf8");
    expect(sheet).toContain("<v>42</v>");
  });

  it("meloloskan karakter XML pada teks", () => {
    const buffer = buildXlsx([{ name: "S", rows: [["Judul"], ["A & B <x>"]] }]);
    const sheet = readZipEntries(buffer).get("xl/worksheets/sheet1.xml")!.toString("utf8");
    expect(sheet).toContain("A &amp; B &lt;x&gt;");
  });

  it("membatasi nama lembar menjadi 31 karakter", () => {
    const buffer = buildXlsx([
      { name: "Nama Lembar Yang Sangat Panjang Sekali", rows: [["x"]] },
    ]);
    const workbook = readZipEntries(buffer).get("xl/workbook.xml")!.toString("utf8");
    const match = workbook.match(/name="([^"]+)"/g) ?? [];
    for (const attribute of match) {
      const value = attribute.slice(6, -1);
      expect(value.length).toBeLessThanOrEqual(31);
    }
  });

  it("memakai tipe MIME xlsx resmi", () => {
    expect(XLSX_MIME).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
  });
});
