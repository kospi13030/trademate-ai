"use client";
import { useEffect, useState } from "react";
import { useCostTables } from "@/lib/data";
import { krw, unitCost } from "@/lib/calc";
import { makeTable, TPL_SUM } from "@/lib/seed";
import type { CostTable } from "@/lib/types";

export default function CostTables() {
  const { tables, error, create: createTable, update, remove: removeTable } = useCostTables();
  const [msg, setMsg] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [draft, setDraft] = useState<CostTable | null>(null);

  const list = tables ?? [];
  useEffect(() => {
    setDraft(list.find((t) => t.id === sel) ? structuredClone(list.find((t) => t.id === sel)!) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, tables]);

  const groups = [...new Set(list.map((t) => t.type))];

  const run = async (fn: () => Promise<void>, ok: string) => {
    try { await fn(); setMsg(ok); } catch (e) { setMsg(e instanceof Error ? e.message : "실패"); }
  };
  const create = () =>
    run(async () => {
      const c = makeTable("", "Pad-mounted Transformer", "새 원가표", 300, "Cu", "Loop", TPL_SUM);
      const r = await createTable({ ...c, items: c.items.map((i) => ({ ...i, cost: 0 })) });
      setSel(r.id);
    }, "새 원가표를 만들었습니다");
  const save = () => draft && run(() => update(draft), "저장했습니다");
  const remove = () =>
    draft && run(async () => { await removeTable(draft.id); setSel(null); }, "삭제했습니다");

  return (
    <>
      <div className="eyebrow">Cost Tables</div>
      <h1>제품별 원가표 관리</h1>
      <p className="sub">제품 · 사양별 기준 원가표를 등록하고 수정합니다. 견적 작성 중 수정한 원가는 기준 원가표에 자동으로 반영되지 않으며, 반영하려면 별도로 승인해야 합니다.</p>
      {error && <p className="err">DB 연결 오류: {error}</p>}
      {msg && <p className="note">{msg}</p>}
      <div className="cost-layout">
        <div className="card list">
          <button className="btn sm" style={{ width: "auto", marginBottom: 8, color: "#fff" }} onClick={create}>+ 새 원가표 등록</button>
          {tables === null && <p className="note">불러오는 중…</p>}
          {groups.map((g) => (
            <div key={g}>
              <h3>{g}</h3>
              {list.filter((t) => t.type === g).map((t) => (
                <button key={t.id} className={t.id === sel ? "on" : ""} onClick={() => setSel(t.id)}>
                  {t.name}
                  <small>{krw(unitCost(t.items))} · 수정 {new Date(t.updated).toLocaleString("ko-KR")}</small>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="card">
          {!draft ? (
            <p className="note">왼쪽에서 원가표를 선택하거나 새 원가표를 등록하세요.</p>
          ) : (
            <>
              <div className="row"><h2>원가표 상세</h2><div className="sp" /><button className="btn ghost sm" onClick={remove}>삭제</button></div>
              <div className="grid g2">
                <div className="f"><label>이름</label><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
                <div className="f"><label>제품 종류</label><input value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })} /></div>
                <div className="f"><label>용량 (kVA)</label><input type="number" value={draft.kva} onChange={(e) => setDraft({ ...draft, kva: +e.target.value || 0 })} /></div>
                <div className="f"><label>권선 재질</label>
                  <select value={draft.wind} onChange={(e) => setDraft({ ...draft, wind: e.target.value as "Cu" | "Al" })}><option>Cu</option><option>Al</option></select></div>
              </div>
              <table>
                <thead><tr><th>구분</th><th>항목</th><th className="num">대당 단가 (KRW)</th></tr></thead>
                <tbody>
                  {draft.items.map((it, i) => (
                    <tr key={i}>
                      <td>{it.group}</td><td>{it.name}</td>
                      <td><input className="num" type="number" value={it.cost}
                        onChange={(e) => setDraft({ ...draft, items: draft.items.map((x, j) => (j === i ? { ...x, cost: +e.target.value || 0 } : x)) })} /></td>
                    </tr>
                  ))}
                  <tr><th colSpan={2}>대당 총원가</th><th className="num">{krw(unitCost(draft.items))}</th></tr>
                </tbody>
              </table>
              <div className="nav"><span className="note">금액은 시연용 가상 데이터입니다.</span><button className="btn" onClick={save}>저장</button></div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
