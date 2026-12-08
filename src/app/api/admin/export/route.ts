import ExcelJS from "exceljs";
import { requireUser, route } from "@/lib/http";
import { exportRows, findOrders } from "@/lib/reports";

export const GET = route(async (req) => {
  await requireUser(req, true);
  const q = new URL(req.url).searchParams;
  const rows = exportRows(await findOrders(q));
  const file = (body: BodyInit, type: string, ext: string) =>
    new Response(body, { headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="orders.${ext}"` } });

  if (q.get("format") === "xlsx") {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Orders", { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.addRows(rows);
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach((c, i) => (c.width = [3, 10].includes(i) ? 50 : 18));
    return file(new Uint8Array(await book.xlsx.writeBuffer()), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx");
  }
  const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  return file("﻿" + csv, "text/csv; charset=utf-8", "csv"); // BOM keeps Arabic readable in Excel
});
