import type { Analysis, CostItem, CostTable, Draft, Quote } from "./types";

export const krw = (n: number) => "₩" + Math.round(n).toLocaleString("en-US");
export const usd = (n: number) =>
  "US$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const unitCost = (items: CostItem[]) => items.reduce((s, i) => s + Number(i.cost || 0), 0);
export const unitPriceUSD = (d: Draft) => (unitCost(d.items) * (1 + d.margin / 100)) / d.fx;
export const totalUSD = (d: Draft) => unitPriceUSD(d) * d.qty;

/** 문의 사양과 가장 가까운 원가표 점수 */
export function score(c: CostTable, a: Analysis) {
  const f = a.F;
  let s = 0;
  const k = parseInt(f.capacity?.v) || 0;
  if (/pad/i.test(f.type?.v ?? "") === /pad/i.test(c.type)) s += 4;
  if (/pole/i.test(f.type?.v ?? "") === /pole/i.test(c.type)) s += 4;
  s += k === c.kva ? 6 : -Math.abs(k - c.kva) / 200;
  if (/cu|copper/i.test(f.winding?.v ?? "") && c.wind === "Cu") s += 2;
  if (/al/i.test(f.winding?.v ?? "") && c.wind === "Al") s += 2;
  if (f.config?.v && c.cfg === f.config.v) s += 1;
  return s;
}

export function newQuoteNo(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `TM-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function buildQuote(d: Draft): Quote {
  const a = d.a!;
  const F = a.F;
  const now = new Date();
  return {
    no: d.savedNo ?? newQuoteNo(now),
    at: now.toISOString(),
    buyer: a.company || "(Buyer)",
    contact: a.contact,
    country: a.country,
    product: `${F.type?.v || "Transformer"} ${F.capacity?.v || ""} × ${d.qty}`.replace(/\s+/g, " "),
    desc: [
      F.type?.v,
      F.capacity?.v,
      [F.pv?.v, F.sv?.v].filter(Boolean).join(" / "),
      [F.hz?.v, F.phase?.v].filter(Boolean).join(", "),
      F.winding?.v && `${F.winding.v} winding`,
      F.cooling?.v,
      F.config?.v,
      F.connection?.v,
      ...a.other.split("\n").map((s) => s.trim()),
    ].filter(Boolean) as string[],
    qty: d.qty,
    unit: unitPriceUSD(d),
    total: totalUSD(d),
    incoterm: F.incoterm?.v || d.incoterm || "TBD",
    payment: F.payment?.v || "To be agreed",
    delivery: F.delivery?.v || "To be agreed",
    validity: d.validity,
    exported: false,
  };
}

export function quoteText(q: Quote) {
  return `QUOTATION ${q.no}\nDate: ${q.at.slice(0, 10)}\nTo: ${q.buyer}\n\n${q.desc.join(", ")}\nQty: ${q.qty}\nUnit price: ${usd(q.unit)}\nTotal (${q.incoterm}): ${usd(q.total)}\n\nPayment: ${q.payment}\nDelivery: ${q.delivery}\nValidity: ${q.validity} days`;
}
