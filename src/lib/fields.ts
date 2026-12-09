export type FieldDef = { key: string; label: string; optional?: boolean; en: string };

export const SPEC_FIELDS: FieldDef[] = [
  { key: "type", label: "제품 종류", en: "Product type" },
  { key: "capacity", label: "용량", en: "Rated capacity (kVA)" },
  { key: "qty", label: "수량", en: "Quantity" },
  { key: "pv", label: "1차 전압", en: "Primary voltage" },
  { key: "sv", label: "2차 전압", en: "Secondary voltage" },
  { key: "hz", label: "주파수", en: "Frequency" },
  { key: "phase", label: "상", en: "Number of phases" },
  { key: "winding", label: "권선 재질", en: "Winding material (Copper / Aluminum)" },
  { key: "cooling", label: "냉각 방식", en: "Cooling type (e.g., ONAN)" },
  { key: "config", label: "Loop / Radial", en: "Feed type (Loop / Radial)" },
  { key: "connection", label: "연결 방식(선택)", optional: true, en: "Vector group / connection" },
];

export const TERM_FIELDS: FieldDef[] = [
  { key: "incoterm", label: "인코텀즈", en: "Incoterms (e.g., FOB, CIF)" },
  { key: "payment", label: "결제 조건", en: "Preferred payment terms" },
  { key: "delivery", label: "납기 조건", en: "Required delivery time" },
];

export const REQUIRED = [...SPEC_FIELDS.filter((f) => !f.optional), ...TERM_FIELDS];
export const ALL_FIELDS = [...SPEC_FIELDS, ...TERM_FIELDS];

export const STEPS = [
  "문의 입력",
  "AI 사양 분석",
  "누락 정보 확인",
  "원가표 불러오기",
  "원가 · 단가 계산",
  "견적서 확인",
  "PDF 다운로드",
];

export const INCOTERMS: Record<string, [string, string]> = {
  FOB: ["국내 운송, 수출 통관 · 선적항 비용", "해상 · 항공 운임, 적하보험, 도착지 비용"],
  CIF: ["국내 운송, 수출 통관, 해상 운임, 적하보험", "도착지 하역 · 통관 · 내륙 운송"],
  CFR: ["국내 운송, 수출 통관, 해상 운임", "적하보험, 도착지 비용"],
  EXW: ["공장 인도 가격만 포함", "모든 운송 · 통관 · 보험"],
};

export const SAMPLES = [
  `Dear Sales Team,
We are interested in purchasing 10 units of 300kVA Pad-mounted Transformers.
Primary Voltage: 34.5kV
Secondary Voltage: 480Y/277V
Frequency: 60Hz
Phase: 3 Phase
Please provide your quotation with FOB Busan terms.
Best regards,
ABC Corporation`,
  `Hello,
We need around 5 pad-mounted transformers, 300kVA or 500kVA, for our new substation project.
Primary voltage 22.9kV or 34.5kV, secondary 208Y/120V. 60Hz, three phase.
Winding: copper or aluminum, whichever is cheaper. Loop feed preferred, but radial is also acceptable.
Terms: CIF Los Angeles, payment by L/C.
Regards,
Global Power Inc.`,
  `Dear Sir,
Please quote 20 units of 500kVA Pad-mounted Transformer.
Primary: 13.2kV, Secondary: 480Y/277V, 60Hz, 3 Phase.
Copper winding, ONAN cooling, Loop feed, Dyn11 connection.
Incoterms: FOB Busan. Payment: T/T 30% advance, 70% before shipment.
Delivery within 12 weeks after PO.
Thank you,
Pacific Utilities Co.`,
];
