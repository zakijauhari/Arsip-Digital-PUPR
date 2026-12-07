import { describe, expect, it } from "vitest";
import {
  detectMimeFromSignature,
  extensionOf,
  sanitizeFileName,
  validateUpload,
} from "@/lib/storage";
import { MAX_UPLOAD_BYTES } from "@/lib/config";

function fileFromBytes(bytes: number[], name: string): File {
  return new File([new Uint8Array(bytes)], name);
}

const PDF_BYTES = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]; // %PDF-1.7
const PNG_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_BYTES = [0xff, 0xd8, 0xff, 0xe0];
const ZIP_BYTES = [0x50, 0x4b, 0x03, 0x04];

describe("lib/storage (sanitizeFileName)", () => {
  it("membuang komponen path dan hanya menyisakan nama berkas", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFileName("C:\\Users\\a\\berkas.pdf")).toBe("berkas.pdf");
  });

  it("mengganti karakter terlarang dan membuang titik di akhir", () => {
    expect(sanitizeFileName('a<b>:"c.pdf')).toBe("a_b___c.pdf");
    expect(sanitizeFileName("file...")).toBe("file");
  });

  it("memberi nama cadangan untuk input kosong", () => {
    expect(sanitizeFileName("")).toBe("berkas");
  });
});

describe("lib/storage (extensionOf)", () => {
  it("mengembalikan ekstensi dalam huruf kecil", () => {
    expect(extensionOf("Arsip.PDF")).toBe("pdf");
    expect(extensionOf("tanpa-ekstensi")).toBe("");
  });
});

describe("lib/storage (detectMimeFromSignature)", () => {
  it("mengenali PDF, PNG, dan JPEG dari magic bytes", () => {
    expect(detectMimeFromSignature(Buffer.from(PDF_BYTES), "pdf")).toBe("application/pdf");
    expect(detectMimeFromSignature(Buffer.from(PNG_BYTES), "png")).toBe("image/png");
    expect(detectMimeFromSignature(Buffer.from(JPEG_BYTES), "jpg")).toBe("image/jpeg");
  });

  it("menolak arsip ZIP biasa", () => {
    expect(detectMimeFromSignature(Buffer.from(ZIP_BYTES), "docx")).toBeNull();
  });
});

describe("lib/storage (validateUpload)", () => {
  it("menolak input yang bukan berkas", async () => {
    const result = await validateUpload("bukan berkas");
    expect(result.ok).toBe(false);
  });

  it("menolak ekstensi yang tidak diizinkan", async () => {
    const result = await validateUpload(fileFromBytes(PDF_BYTES, "skrip.exe"));
    expect(result.ok).toBe(false);
  });

  it("menolak isi yang tidak cocok dengan ekstensi", async () => {
    const result = await validateUpload(fileFromBytes(PNG_BYTES, "dokumen.pdf"));
    expect(result.ok).toBe(false);
  });

  it("menerima PDF yang sah dan memberi metadata ternormalisasi", async () => {
    const result = await validateUpload(fileFromBytes(PDF_BYTES, "surat.pdf"));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.file.mimeType).toBe("application/pdf");
      expect(result.file.extension).toBe("pdf");
      expect(result.file.originalFileName).toBe("surat.pdf");
    }
  });

  it("menolak berkas yang melebihi batas ukuran", async () => {
    const big = new Uint8Array(MAX_UPLOAD_BYTES + 1);
    big.set(PDF_BYTES, 0);
    const file = new File([big], "besar.pdf");
    const result = await validateUpload(file);
    expect(result.ok).toBe(false);
  });
});
