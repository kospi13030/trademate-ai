import type { Analysis, FieldState } from "./types";
import { REQUIRED } from "./fields";

/** API 키가 없을 때 쓰는 규칙 기반 분석(데모). 없는 정보는 만들지 않는다. */
export function analyzeRules(t: string): Analysis {
  const F: Record<string, FieldState> = {};
  const set = (k: string, v: string, s?: FieldState["s"]) => {
    F[k] = { v, s: s ?? (v ? "ok" : "missing") };
  };

  set("type", /pad[- ]?mount/i.test(t) ? "Pad-mounted Transformer" : /pole[- ]?mount/i.test(t) ? "Pole-mounted Transformer" : /transformer/i.test(t) ? "Transformer" : "");

  const kva = [...new Set([...t.matchAll(/(\d{2,4})\s*kva/gi)].map((m) => m[1]))];
  kva.length > 1 ? set("capacity", "", "check") : set("capacity", kva[0] ? `${kva[0]} kVA` : "");

  const q = t.match(/(\d+)\s*(?:units?|sets?|pcs|pieces)/i) ||
    t.match(/(?:around|about|need|quote|purchase|purchasing)\s+(\d+)\s+(?:[\w-]+\s+){0,2}transformers?/i);
  set("qty", q ? `${q[1]} Units` : "");

  const pk = t.match(/primary[^\n\d]{0,20}(\d+(?:\.\d+)?)\s*kv(?:\s*(?:or|\/)\s*(\d+(?:\.\d+)?)\s*kv)?/i);
  pk && pk[2] ? set("pv", "", "check") : set("pv", pk ? `${pk[1]} kV` : "");

  const sk = t.match(/secondary[^\n\d]{0,20}(\d{3,4}(?:Y\/\d{3,4})?)\s*v?/i);
  set("sv", sk ? `${sk[1]} V` : "");

  const hz = t.match(/(\d{2})\s*hz/i);
  set("hz", hz ? `${hz[1]} Hz` : "");

  const ph = t.match(/(3|three|single|1)[- ]?phase/i);
  set("phase", ph ? (/3|three/i.test(ph[1]) ? "3 Phase" : "Single Phase") : "");

  const cu = /copper|\bcu\b/i.test(t);
  const al = /alumin|\bal\b/i.test(t);
  cu && al ? set("winding", "", "check") : set("winding", cu ? "Copper (Cu)" : al ? "Aluminum (Al)" : "");

  const co = t.match(/\b(ONAN|ONAF|KNAN|AN|AF)\b/);
  set("cooling", co ? co[1] : "");

  const lp = /loop/i.test(t);
  const rd = /radial/i.test(t);
  lp && rd ? set("config", "", "check") : set("config", lp ? "Loop" : rd ? "Radial" : "");

  const cn = t.match(/\b(Dyn\d+|Yyn\d+|Dd\d+)\b/i);
  set("connection", cn ? cn[1] : "", cn ? "ok" : "none");

  const inc = t.match(/\b(FOB|CIF|CFR|EXW|DDP|FCA)\b[ \t]*([A-Z][A-Za-z]+(?:[ \t][A-Z][a-z]+)?)?/);
  set("incoterm", inc ? inc[1].toUpperCase() + (inc[2] ? ` ${inc[2]}` : "") : "");

  const pm = t.match(/(?:payment[^\n:]*:?|by)\s*((?:T\/T|L\/C|D\/P|TT|LC)[^\n.]*)/i) || t.match(/\b(L\/C|T\/T)\b[^\n.]*/i);
  set("payment", pm ? (pm[1] || pm[0]).trim() : "");

  const dl = t.match(/delivery[^\n.]*/i) || t.match(/within\s+\d+\s+(?:weeks|days|months)[^\n.]*/i);
  set("delivery", dl ? dl[0].replace(/^delivery\s*:?\s*/i, "").trim() : "");

  const lines = t.trim().split("\n").filter(Boolean);
  const last = lines[lines.length - 1] ?? "";
  const company = /regards|thank|sincerely/i.test(last) || last.length >= 50 ? "" : last.trim();
  const email = t.match(/[\w.+-]+@[\w.-]+/)?.[0] ?? "";

  const a: Analysis = { company, contact: "", country: "", email, other: "", summary: "", F, source: "rules" };
  a.summary = makeSummary(a);
  return a;
}

export function missingOf(a: Analysis) {
  return REQUIRED.filter((f) => a.F[f.key] && a.F[f.key].s !== "ok");
}

export function makeSummary(a: Analysis) {
  const g = (k: string) => a.F[k]?.v;
  const m = missingOf(a).length;
  return (
    `${a.company || "바이어"}이(가) ${g("capacity") || "용량 미정"} ${g("type") || "변압기"} ${g("qty") || "수량 미정"}에 대한 견적을 요청했습니다. ` +
    (g("incoterm") ? `인코텀즈는 ${g("incoterm")}입니다. ` : "") +
    (m ? `확인이 필요한 항목이 ${m}건 있습니다.` : "모든 필수 정보가 확인되었습니다.")
  );
}
