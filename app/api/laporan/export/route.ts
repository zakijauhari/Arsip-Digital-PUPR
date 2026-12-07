import { ACTIONS, getClientIp, logActivity } from "@/lib/activity-log";
import { getCurrentUser } from "@/lib/dal";
import { buildCsv, contentDisposition, exportFileName } from "@/lib/export";
import { formatDateID, formatDateTimeID } from "@/lib/format";
import { PERMISSIONS, can } from "@/lib/roles";
import { ReportFilterSchema } from "@/lib/validation/report";
import { getReport } from "@/server/report-service";
import { XLSX_MIME, buildXlsx, type XlsxSheet } from "@/lib/xlsx";

/**
 * Ekspor laporan ke CSV atau XLSX (prd.md §5.8). Otorisasi diperiksa di server
 * karena rute `/api` tidak melewati proxy.
 *
 * Query `format` = `csv` (default) atau `xlsx`.
 */
export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Harus masuk terlebih dahulu.", { status: 401 });
  }
  if (!can(user.role, PERMISSIONS.REPORT_VIEW)) {
    return new Response("Tidak memiliki izin mengekspor laporan.", { status: 403 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "xlsx" ? "xlsx" : "csv";

  const parsed = ReportFilterSchema.safeParse({
    dateFrom: url.searchParams.get("dateFrom") ?? "",
    dateTo: url.searchParams.get("dateTo") ?? "",
    categoryId: url.searchParams.get("categoryId") ?? "",
    unitName: url.searchParams.get("unitName") ?? "",
    status: url.searchParams.get("status") ?? "all",
  });
  if (!parsed.success) {
    return new Response("Parameter laporan tidak valid.", { status: 400 });
  }

  const report = await getReport(parsed.data);

  await logActivity({
    action: ACTIONS.REPORT_EXPORT,
    userId: user.id,
    entityType: "report",
    description: `Mengekspor laporan ${format.toUpperCase()} (${
      report.rows.length
    } dari ${report.total} dokumen).`,
    ipAddress: await getClientIp(),
  });

  const stamp = formatDateTimeID(new Date());

  if (format === "xlsx") {
    const sheets: XlsxSheet[] = [
      {
        name: "Ringkasan",
        widths: [28, 22],
        rows: [
          ["Metrik", "Nilai"],
          ["Total dokumen (sesuai filter)", report.total],
          ["Ditampilkan", report.rows.length],
          ["Dibuat pada", stamp],
          ["Dibuat oleh", user.name],
        ],
      },
      {
        name: "Per Kategori",
        widths: [34, 12],
        rows: [["Kategori", "Jumlah"], ...report.byCategory.map((row) => [row.label, row.count])],
      },
      {
        name: "Per Unit",
        widths: [34, 12],
        rows: [["Unit / Bidang", "Jumlah"], ...report.byUnit.map((row) => [row.label, row.count])],
      },
      {
        name: "Per Tahun",
        widths: [14, 12],
        rows: [["Tahun", "Jumlah"], ...report.byYear.map((row) => [row.label, row.count])],
      },
      {
        name: "Daftar Dokumen",
        widths: [5, 46, 26, 22, 22, 18, 14, 14, 20, 20],
        rows: [
          [
            "No",
            "Judul",
            "Nomor Dokumen",
            "Kategori",
            "Unit/Bidang",
            "Tanggal Dokumen",
            "Status",
            "Tingkat Akses",
            "Diunggah Oleh",
            "Ditambahkan",
          ],
          ...report.rows.map((row, index) => [
            index + 1,
            row.title,
            row.documentNumber ?? "",
            row.categoryName,
            row.unitName ?? "",
            formatDateID(row.documentDate),
            row.status === "archived" ? "Diarsipkan" : "Aktif",
            row.accessLevel === "restricted" ? "Terbatas" : "Internal",
            row.uploaderName,
            formatDateTimeID(row.createdAt),
          ]),
        ],
      },
    ];

    const xlsx = buildXlsx(sheets);
    return new Response(new Uint8Array(xlsx), {
      status: 200,
      headers: {
        "Content-Type": XLSX_MIME,
        "Content-Disposition": contentDisposition(exportFileName("laporan-arsip", "xlsx"), false),
        "Cache-Control": "private, no-store",
      },
    });
  }

  const headers = [
    "No",
    "Judul",
    "Nomor Dokumen",
    "Kategori",
    "Unit/Bidang",
    "Tanggal Dokumen",
    "Status",
    "Tingkat Akses",
    "Diunggah Oleh",
    "Ditambahkan",
  ];
  const rows = report.rows.map((row, index) => [
    index + 1,
    row.title,
    row.documentNumber ?? "",
    row.categoryName,
    row.unitName ?? "",
    formatDateID(row.documentDate),
    row.status === "archived" ? "Diarsipkan" : "Aktif",
    row.accessLevel === "restricted" ? "Terbatas" : "Internal",
    row.uploaderName,
    formatDateTimeID(row.createdAt),
  ]);

  const csv = buildCsv(headers, rows);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": contentDisposition(exportFileName("laporan-arsip", "csv"), false),
      "Cache-Control": "private, no-store",
    },
  });
}
