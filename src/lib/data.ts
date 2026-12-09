"use client";
import { useCallback, useEffect, useState } from "react";
import type { CostTable, Quote } from "./types";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "요청에 실패했습니다.");
  return res.json() as Promise<T>;
}

/** 견적 목록 — 로드 전에는 quotes가 null */
export function useQuotes() {
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try { setQuotes(await api<Quote[]>("/api/quotes")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "불러오기 실패"); setQuotes((p) => p ?? []); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  return {
    quotes, error, reload,
    save: async (q: Quote) => { const r = await api<Quote>("/api/quotes", { method: "POST", body: JSON.stringify(q) }); await reload(); return r; },
    markExported: async (no: string) => { await api(`/api/quotes/${encodeURIComponent(no)}`, { method: "PATCH", body: JSON.stringify({ exported: true }) }); await reload(); },
    remove: async (no: string) => { await api(`/api/quotes/${encodeURIComponent(no)}`, { method: "DELETE" }); await reload(); },
  };
}

/** 원가표 목록 — 로드 전에는 tables가 null */
export function useCostTables() {
  const [tables, setTables] = useState<CostTable[] | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try { setTables(await api<CostTable[]>("/api/cost-tables")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "불러오기 실패"); setTables((p) => p ?? []); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  return {
    tables, error, reload,
    create: async (t: Omit<CostTable, "id" | "updated">) => { const r = await api<CostTable>("/api/cost-tables", { method: "POST", body: JSON.stringify(t) }); await reload(); return r; },
    update: async (t: CostTable) => { await api(`/api/cost-tables/${t.id}`, { method: "PUT", body: JSON.stringify(t) }); await reload(); },
    remove: async (id: string) => { await api(`/api/cost-tables/${id}`, { method: "DELETE" }); await reload(); },
  };
}
