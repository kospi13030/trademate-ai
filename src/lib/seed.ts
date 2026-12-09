import type { CostItem, CostTable } from "./types";

// 300kVA Al Loop 기준 BOM 구조 (시연용 가상 금액)
const TPL: [string, string, number, ("dom" | "exp")?][] = [
  ["BOM 자재비", "규소강판 철심", 3744000],
  ["BOM 자재비", "고압 권선 자재", 1612000],
  ["BOM 자재비", "저압 권선 자재", 950000],
  ["BOM 자재비", "절연재 · 절연지", 3200000],
  ["BOM 자재비", "탱크 · 외함", 1426000],
  ["BOM 자재비", "변압기 절연유", 1110000],
  ["BOM 자재비", "부싱 · 탭체인저", 380000],
  ["BOM 자재비", "보호장치 · 부속품", 1650000],
  ["권선 외주비", "고압 권선 외주", 1400000],
  ["권선 외주비", "저압 권선 외주", 800000],
  ["포장비", "수출 목재 포장", 420000],
  ["물류비", "국내 운송", 130000, "dom"],
  ["물류비", "수출 통관 · 선적항 비용", 90000, "exp"],
  ["기타 비용", "검사 · 시험비", 1200000],
  ["기타 비용", "부대 비용", 650000],
];
export const TPL_SUM = TPL.reduce((a, x) => a + x[2], 0);

export function makeItems(total: number): CostItem[] {
  const k = total / TPL_SUM;
  return TPL.map((x) => ({
    group: x[0],
    name: x[1],
    cost: Math.round((x[2] * k) / 1000) * 1000,
    log: x[3] ?? "",
  }));
}

export function makeTable(
  id: string, type: string, name: string, kva: number, wind: "Cu" | "Al", cfg: string, total: number
): CostTable {
  return { id, type, name, kva, wind, cfg, items: makeItems(total), updated: new Date().toISOString() };
}

const P = "Pad-mounted Transformer";
const L = "Pole-mounted Transformer";
export function seedTables(): CostTable[] {
  return [
    [P, "Pad-mounted 167kVA (Cu, Loop)", 167, "Cu", "Loop", 17616084],
    [P, "Pad-mounted 300kVA (Al, Loop)", 300, "Al", "Loop", 18762000],
    [P, "Pad-mounted 300kVA (Cu, Loop)", 300, "Cu", "Loop", 25640000],
    [P, "Pad-mounted 300kVA (Cu, Radial)", 300, "Cu", "Radial", 25085000],
    [P, "Pad-mounted 500kVA (Cu, Loop)", 500, "Cu", "Loop", 37379299],
    [P, "Pad-mounted 750kVA (Cu, Loop)", 750, "Cu", "Loop", 51788722],
    [P, "Pad-mounted 1000kVA (Cu, Loop)", 1000, "Cu", "Loop", 66033287],
    [P, "Pad-mounted 2500kVA (Cu, Loop)", 2500, "Cu", "Loop", 150024141],
    [P, "Pad-mounted 3000kVA (Cu, Loop)", 3000, "Cu", "Loop", 177737446],
    [L, "Pole-mounted 25kVA (Cu)", 25, "Cu", "", 4251706],
    [L, "Pole-mounted 50kVA (Cu)", 50, "Cu", "", 5959500],
    [L, "Pole-mounted 75kVA (Cu)", 75, "Cu", "", 7632142],
    [L, "Pole-mounted 100kVA (Cu)", 100, "Cu", "", 9275812],
  ].map((s, i) => makeTable(`ct${i}`, ...(s as [string, string, number, "Cu" | "Al", string, number])));
}
