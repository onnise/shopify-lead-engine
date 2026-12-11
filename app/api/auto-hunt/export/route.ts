import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { cleanStoreName } from "@/lib/store-name";

export const runtime = "nodejs";

interface Row {
  id: string;
  name: string;
  url: string;
  cro: number;
  overall: number;
  issues: string[];
  subNiche: string;
  message: string;
  contacts: {
    whatsapp: string | null;
    whatsappSource: string | null;
    phones: string[];
    instagram: string | null;
    facebook: string | null;
  };
}

const COLUMNS = [
  { header: "Category", key: "category", width: 22 },
  { header: "Sub-niche", key: "subNiche", width: 22 },
  { header: "Store", key: "name", width: 26 },
  { header: "Website", key: "url", width: 34 },
  { header: "CRO score", key: "cro", width: 11 },
  { header: "Overall score", key: "overall", width: 13 },
  { header: "Main issues", key: "issues", width: 48 },
  { header: "WhatsApp / Phone (A)", key: "phone", width: 22 },
  { header: "WhatsApp link", key: "waLink", width: 30 },
  { header: "Other phones", key: "otherPhones", width: 22 },
  { header: "Instagram (B)", key: "instagram", width: 28 },
  { header: "Facebook", key: "facebook", width: 28 },
  { header: "Pitch message", key: "message", width: 80 },
];

function toRow(category: string, q: Row) {
  const c = q.contacts;
  const mainPhone = c.whatsapp ?? c.phones[0] ?? null;
  const others = (c.whatsapp ? c.phones : c.phones.slice(1)).map((p) => `+${p}`).join(", ");
  return {
    category,
    subNiche: q.subNiche,
    name: cleanStoreName(q.name, q.url),
    url: q.url,
    cro: q.cro,
    overall: q.overall,
    issues: q.issues.join("\n"),
    phone: mainPhone ? `+${mainPhone}${c.whatsapp && c.whatsappSource === "phone" ? " (from phone)" : ""}` : "",
    waLink: c.whatsapp ? { text: `wa.me/${c.whatsapp}`, hyperlink: `https://wa.me/${c.whatsapp}` } : "",
    otherPhones: others,
    instagram: c.instagram ? { text: `@${c.instagram}`, hyperlink: `https://instagram.com/${c.instagram}` } : "",
    facebook: c.facebook ? { text: c.facebook, hyperlink: `https://facebook.com/${c.facebook}` } : "",
    message: q.message,
  };
}

function styleSheet(ws: ExcelJS.Worksheet) {
  ws.columns = COLUMNS;
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF6D28D9" } };
  header.alignment = { vertical: "middle", wrapText: true };
  header.height = 22;
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

function addRows(ws: ExcelJS.Worksheet, rows: ReturnType<typeof toRow>[]) {
  for (const r of rows) {
    const row = ws.addRow(r);
    row.alignment = { vertical: "top", wrapText: true };
    for (const key of ["waLink", "instagram", "facebook"] as const) {
      if (r[key]) row.getCell(key).font = { color: { argb: "FF2563EB" }, underline: true };
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    const { categories } = (await req.json()) as { categories: Record<string, Row[]> };
    const wb = new ExcelJS.Workbook();
    wb.creator = "Shopify Agency OS";

    const all = wb.addWorksheet("All stores");
    styleSheet(all);
    for (const [category, rows] of Object.entries(categories ?? {})) {
      const mapped = rows.map((q) => toRow(category, q));
      addRows(all, mapped);
      if (rows.length) {
        // Sheet names: max 31 chars, no \ / ? * [ ] :
        const ws = wb.addWorksheet(category.replace(/[\\/?*[\]:]/g, " ").slice(0, 31));
        styleSheet(ws);
        addRows(ws, mapped);
      }
    }

    const buffer = await wb.xlsx.writeBuffer();
    return new NextResponse(buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="auto-hunt.xlsx"',
      },
    });
  } catch (error) {
    console.error("POST /api/auto-hunt/export error:", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
