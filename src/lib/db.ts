import { prisma } from "./prisma";
import { seedTables } from "./seed";
import type { CostItem, CostTable, Quote } from "./types";

type QuoteRow = Awaited<ReturnType<typeof prisma.quote.findFirstOrThrow>>;
type CostRow = Awaited<ReturnType<typeof prisma.costTable.findFirstOrThrow>>;

export const toQuote = (r: QuoteRow): Quote => ({
  no: r.no, at: r.createdAt.toISOString(), buyer: r.buyer, contact: r.contact, country: r.country,
  product: r.product, desc: JSON.parse(r.desc) as string[], qty: r.qty, unit: r.unit, total: r.total,
  incoterm: r.incoterm, payment: r.payment, delivery: r.delivery, validity: r.validity, exported: r.exported,
});

export const toTable = (r: CostRow): CostTable => ({
  id: r.id, type: r.type, name: r.name, kva: r.kva, wind: r.wind as "Cu" | "Al", cfg: r.cfg,
  items: JSON.parse(r.items) as CostItem[], updated: r.updatedAt.toISOString(),
});

export const quoteData = (q: Quote) => ({
  buyer: q.buyer, contact: q.contact, country: q.country, product: q.product, desc: JSON.stringify(q.desc),
  qty: Math.round(q.qty), unit: q.unit, total: q.total, incoterm: q.incoterm, payment: q.payment,
  delivery: q.delivery, validity: Math.round(q.validity), exported: q.exported,
});

export const tableData = (t: Pick<CostTable, "type" | "name" | "kva" | "wind" | "cfg" | "items">) => ({
  type: t.type, name: t.name, kva: Math.round(t.kva), wind: t.wind, cfg: t.cfg ?? "", items: JSON.stringify(t.items),
});

let seeding: Promise<void> | null = null;
/** 원가표가 비어 있으면 시연용 기본 원가표 13종을 한 번만 넣는다. */
export function ensureSeed() {
  seeding ??= (async () => {
    if ((await prisma.costTable.count()) === 0) {
      for (const t of seedTables()) await prisma.costTable.create({ data: tableData(t) });
    }
  })().catch((e) => { seeding = null; throw e; });
  return seeding;
}
