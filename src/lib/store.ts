"use client";
import { useCallback, useEffect, useState } from "react";

/** localStorage에 저장되는 상태. 로드 전에는 null. */
export function useLocal<T>(key: string, init: () => T) {
  const [value, setValue] = useState<T | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      setValue(raw ? (JSON.parse(raw) as T) : init());
    } catch {
      setValue(init());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const nv = typeof next === "function" ? (next as (p: T) => T)(prev as T) : next;
        try {
          localStorage.setItem(key, JSON.stringify(nv));
        } catch {}
        return nv;
      });
    },
    [key]
  );

  return [value, set] as const;
}
