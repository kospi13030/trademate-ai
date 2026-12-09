export type FieldStatus = "ok" | "missing" | "check" | "none";
export type FieldState = { v: string; s: FieldStatus };

export type Analysis = {
  company: string;
  contact: string;
  country: string;
  email: string;
  other: string;
  summary: string;
  F: Record<string, FieldState>;
  source: "ai" | "rules";
};

export type CostItem = {
  group: string;
  name: string;
  cost: number; // KRW per unit
  log?: "dom" | "exp" | "";
};

export type CostTable = {
  id: string;
  type: string;
  name: string;
  kva: number;
  wind: "Cu" | "Al";
  cfg: string;
  items: CostItem[];
  updated: string;
};

export type Quote = {
  no: string;
  at: string;
  buyer: string;
  contact: string;
  country: string;
  product: string;
  desc: string[];
  qty: number;
  unit: number; // USD
  total: number; // USD
  incoterm: string;
  payment: string;
  delivery: string;
  validity: number;
  exported: boolean;
};

export type Draft = {
  step: number;
  raw: string;
  a: Analysis | null;
  ctId: string | null;
  qty: number;
  items: CostItem[];
  margin: number;
  fx: number;
  validity: number;
  incoterm: string;
  mail: { kind: "ack" | "miss" | "free"; memo: string };
  savedNo: string | null;
};
