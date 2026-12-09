import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import type { Quote } from "@/lib/types";

export const runtime = "nodejs";

// pdf-lib 표준 폰트(WinAnsi)로 그릴 수 없는 문자는 치환한다.
const clean = (s: string) => String(s ?? "").replace(/[^\x20-\x7E -ÿ]/g, "?");
const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function wrap(text: string, font: PDFFont, size: number, max: number) {
  const out: string[] = [];
  let line = "";
  for (const w of clean(text).split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(t, size) > max && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

export async function POST(req: Request) {
  const q = (await req.json()) as Quote;
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const navy = rgb(0.12, 0.23, 0.54);
  const M = 48, W = 595.28 - M * 2;
  let y = 790;

  const text = (s: string, x: number, yy: number, size = 10, f = reg, color = rgb(0.1, 0.1, 0.1)) =>
    page.drawText(clean(s), { x, y: yy, size, font: f, color });
  const right = (s: string, xr: number, yy: number, size = 10, f = reg) =>
    text(s, xr - f.widthOfTextAtSize(clean(s), size), yy, size, f);

  text("QUOTATION", M, y, 26, bold, navy);
  text("TradeMate AI Export Sales", M, y - 18, 10);
  right(`No. ${q.no}`, M + W, y, 10, bold);
  right(`Date: ${q.at.slice(0, 10)}`, M + W, y - 14, 10);
  right(`Valid for ${q.validity} days`, M + W, y - 28, 10);
  y -= 44;
  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 2, color: navy });
  y -= 24;

  text("To:", M, y, 10, bold);
  text(`${q.buyer}${q.contact ? ` / Attn: ${q.contact}` : ""}${q.country ? `, ${q.country}` : ""}`, M + 24, y);
  y -= 30;

  const cols = { desc: M, qty: M + 290, unit: M + 390, amt: M + W };
  text("Description", cols.desc, y, 9, bold);
  right("Qty", cols.qty + 40, y, 9, bold);
  right("Unit Price (USD)", cols.unit + 50, y, 9, bold);
  right("Amount (USD)", cols.amt, y, 9, bold);
  y -= 6;
  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 1, color: rgb(0.2, 0.2, 0.2) });
  y -= 16;

  const top = y;
  let dy = y;
  for (const d of q.desc) for (const l of wrap(d, reg, 10, 270)) { text(l, cols.desc, dy); dy -= 14; }
  right(String(q.qty), cols.qty + 40, top, 10);
  right(money(q.unit), cols.unit + 50, top, 10);
  right(money(q.total), cols.amt, top, 10);
  y = Math.min(dy, top - 14) - 4;
  page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 0.5, color: rgb(0.7, 0.7, 0.7) });
  y -= 18;
  right(`TOTAL (${q.incoterm})`, cols.unit + 50, y, 11, bold);
  right(`US$${money(q.total)}`, cols.amt, y, 11, bold);
  y -= 40;

  text("Terms", M, y, 11, bold, navy);
  y -= 18;
  const terms: [string, string][] = [
    ["Incoterms", q.incoterm],
    ["Payment", q.payment],
    ["Delivery", q.delivery],
    ["Validity", `${q.validity} days from the date of quotation`],
  ];
  for (const [k, v] of terms) {
    text(`${k}:`, M, y, 10, bold);
    for (const l of wrap(v, reg, 10, W - 90)) { text(l, M + 80, y); y -= 14; }
    y -= 2;
  }

  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${q.no}.pdf"`,
    },
  });
}
