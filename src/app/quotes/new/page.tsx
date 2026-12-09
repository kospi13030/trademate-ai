"use client";
import { useState } from "react";
import Link from "next/link";
import { useCostTables, useQuotes } from "@/lib/data";
import { useLocal } from "@/lib/store";
import { SAMPLES, STEPS, SPEC_FIELDS, TERM_FIELDS, REQUIRED, INCOTERMS, ALL_FIELDS, type FieldDef } from "@/lib/fields";
import { missingOf, makeSummary } from "@/lib/rules";
import { buildQuote, krw, quoteText, score, totalUSD, unitCost, unitPriceUSD, usd } from "@/lib/calc";
import { downloadQuotePdf } from "@/lib/download";
import type { Analysis, CostTable, Draft } from "@/lib/types";
import QuotePaper from "@/components/QuotePaper";

const blank = (): Draft => ({
  step: 1, raw: SAMPLES[0], a: null, ctId: null, qty: 1, items: [], margin: 15, fx: 1380,
  validity: 30, incoterm: "", mail: { kind: "ack", memo: "" }, savedNo: null,
});

const H = ({ children }: { children: React.ReactNode }) => (
  <h2 style={{ fontSize: 22, margin: "4px 0 14px" }}>{children}</h2>
);

export default function NewQuote() {
  const [d, setD] = useLocal<Draft>("tm_draft", blank);
  const { tables } = useCostTables();
  const { save: saveQuote, markExported } = useQuotes();
  if (!d || !tables) return <p className="note">불러오는 중…</p>;

  const patch = (p: Partial<Draft>) => setD((prev) => ({ ...prev, ...p }));
  const setA = (fn: (a: Analysis) => Analysis) => setD((prev) => (prev.a ? { ...prev, a: fn(prev.a) } : prev));
  const go = (step: number) => { patch({ step }); window.scrollTo(0, 0); };
  const maxStep = d.a ? (d.ctId || d.items.length ? 7 : 4) : 1;

  const pickTable = (id: string | null) => {
    const c = tables.find((t) => t.id === id);
    patch({ ctId: c ? c.id : null, items: c ? structuredClone(c.items) : [{ group: "직접 입력", name: "총원가", cost: 0 }] });
  };
  const autoPick = () => {
    if (!d.a) return;
    const best = [...tables].sort((x, y) => score(y, d.a!) - score(x, d.a!))[0];
    if (best) pickTable(best.id);
  };

  return (
    <>
      <div className="eyebrow">New Quotation</div>
      <h1>신규 견적 작성</h1>
      <p className="sub">바이어 문의 입력부터 AI 사양 분석, 원가 계산, 영문 견적서 PDF 생성까지 단계별로 진행합니다.</p>
      <div className="steps">
        {STEPS.map((s, i) => (
          <button key={s} className={d.step === i + 1 ? "on" : d.step > i + 1 ? "done" : ""}
            onClick={() => (i + 1 <= d.step || i + 1 <= maxStep) && go(i + 1)}>
            {d.step > i + 1 ? "✓" : i + 1} {s}
          </button>
        ))}
      </div>
      <div className="eyebrow" style={{ color: "var(--mut)" }}>Step {d.step} / 7</div>

      {d.step === 1 && <Step1 d={d} patch={patch} onDone={(a) => { const q = a.F.qty?.v.match(/\d+/); patch({ a, ctId: null, items: [], qty: q ? +q[0] : 1, incoterm: (a.F.incoterm?.v || "").split(" ")[0], step: 2 }); }} />}
      {d.step === 2 && d.a && <Step2 a={d.a} setA={setA} go={go} />}
      {d.step === 3 && d.a && <Step3 d={d} a={d.a} patch={patch} setA={setA} go={go} onNext={() => { if (!d.ctId && !d.items.length) autoPick(); go(4); }} />}
      {d.step === 4 && d.a && <Step4 d={d} a={d.a} tables={tables} patch={patch} pick={pickTable} go={go} />}
      {d.step === 5 && <Step5 d={d} patch={patch} go={go} />}
      {d.step === 6 && d.a && (
        <Step6 d={d} go={go} onSave={async () => {
          const q = buildQuote(d);
          await saveQuote(q);
          patch({ savedNo: q.no, step: 7 });
        }} />
      )}
      {d.step === 7 && d.a && <Step7 d={d} markExported={markExported} reset={() => { setD(blank()); }} />}
    </>
  );
}

/* ---------------- Step 1 ---------------- */
function Step1({ d, patch, onDone }: { d: Draft; patch: (p: Partial<Draft>) => void; onDone: (a: Analysis) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pdf, setPdf] = useState<{ name: string; b64: string } | null>(null);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
      const buf = new Uint8Array(await f.arrayBuffer());
      let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      setPdf({ name: f.name, b64: btoa(bin) });
    } else patch({ raw: await f.text() });
  };

  const run = async () => {
    if (!d.raw.trim() && !pdf) return setErr("문의 내용을 입력하거나 파일을 올려 주세요.");
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: d.raw, pdfBase64: pdf?.b64 }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "분석 실패");
      if (j.note) sessionStorage.setItem("tm_note", j.note); else sessionStorage.removeItem("tm_note");
      onDone(j.analysis);
    } catch (e) { setErr(e instanceof Error ? e.message : "분석 실패"); }
    setBusy(false);
  };

  return (
    <>
      <H>바이어 문의 입력</H>
      <div className="split">
        <div className="card">
          <div className="note" style={{ marginBottom: 10 }}>이메일 본문이나 RFQ 내용을 붙여넣거나, 바이어가 보낸 파일(PDF · 텍스트 · CSV · 이메일)을 올리세요.</div>
          <div className="row" style={{ marginBottom: 10 }}>
            {["샘플 1: 정보 누락", "샘플 2: 모호·충돌", "샘플 3: 정보 충분"].map((l, i) => (
              <button key={l} className="btn ghost sm" onClick={() => { patch({ raw: SAMPLES[i] }); setPdf(null); }}>{l}</button>
            ))}
            <label className="btn ghost sm" style={{ margin: 0, cursor: "pointer", color: "var(--tx)" }}>
              파일 올리기<input type="file" hidden accept=".pdf,.txt,.csv,.eml,.md,text/*" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            {pdf && <span className="badge b-info">PDF: {pdf.name}</span>}
          </div>
          <textarea rows={16} value={d.raw} placeholder={"Dear Sales Team,\nWe are interested in purchasing ..."} onChange={(e) => patch({ raw: e.target.value })} />
          {err && <p className="err">{err}</p>}
          <div className="nav"><span /><button className="btn" disabled={busy} onClick={run}>{busy && <span className="spin" />}AI 분석하기</button></div>
        </div>
        <div className="card">
          <h2>AI가 분석하는 항목</h2>
          <div className="row" style={{ margin: "10px 0" }}>{ALL_FIELDS.map((f) => <span key={f.key} className="badge b-info">{f.label.replace("(선택)", "")}</span>)}</div>
          <p className="note">
            • 문의에 없는 정보는 임의로 만들지 않고 ‘정보 없음’으로 표시합니다.<br />
            • 모호하거나 서로 충돌하는 사양은 ‘확인 필요’로 표시합니다.<br />
            • 분석 결과는 다음 단계에서 직접 수정할 수 있습니다.
          </p>
        </div>
      </div>
    </>
  );
}

/* ---------------- fields ---------------- */
function Badge({ s }: { s: string }) {
  return s === "ok" ? <span className="badge b-ok">입력 완료</span>
    : s === "check" ? <span className="badge b-chk">확인 필요</span>
    : s === "none" ? <span className="badge b-info">정보 없음</span>
    : <span className="badge b-miss">정보 누락</span>;
}
function FieldInput({ f, a, setA }: { f: FieldDef; a: Analysis; setA: (fn: (a: Analysis) => Analysis) => void }) {
  const x = a.F[f.key] ?? { v: "", s: "missing" as const };
  return (
    <div className="f">
      <label>{f.label} <Badge s={x.s} /></label>
      <input value={x.v} onChange={(e) => {
        const v = e.target.value;
        setA((p) => ({ ...p, F: { ...p.F, [f.key]: { v, s: v.trim() ? "ok" : f.optional ? "none" : "missing" } } }));
      }} />
    </div>
  );
}

/* ---------------- Step 2 ---------------- */
function Step2({ a, setA, go }: { a: Analysis; setA: (fn: (a: Analysis) => Analysis) => void; go: (n: number) => void }) {
  const m = missingOf(a).length;
  const note = typeof window !== "undefined" ? sessionStorage.getItem("tm_note") : null;
  const text = (k: "company" | "contact" | "country" | "email", l: string) => (
    <div className="f"><label>{l}</label><input value={a[k]} onChange={(e) => setA((p) => ({ ...p, [k]: e.target.value }))} /></div>
  );
  return (
    <>
      <H>AI 제품 사양 분석 결과 확인</H>
      <div className="card">
        <div className="row">
          <h2>AI 분석 결과</h2>
          <span className="badge b-info">{a.source === "ai" ? "Claude 분석" : "규칙 기반 데모"}</span>
          <span className={`badge ${m ? "b-miss" : "b-ok"}`}>정보 누락 {m}</span>
        </div>
        {note && <p className="note">{note}</p>}
        <p className="note">AI가 추출한 내용은 직접 수정할 수 있습니다. 문의에 없는 정보는 임의로 채우지 않습니다.</p>
        <p>{a.summary || makeSummary(a)}</p>
        <div className="grid g4">{text("company", "회사")}{text("contact", "담당자")}{text("country", "국가")}{text("email", "이메일")}</div>
        <h3>제품 사양 · {a.F.type?.v || "미확인"}</h3>
        <div className="grid g3">{SPEC_FIELDS.map((f) => <FieldInput key={f.key} f={f} a={a} setA={setA} />)}</div>
        <div className="f"><label>기타 사양 (한 줄에 하나)</label><textarea rows={2} value={a.other} onChange={(e) => setA((p) => ({ ...p, other: e.target.value }))} /></div>
        <h3>거래 조건</h3>
        <div className="grid g3">{TERM_FIELDS.map((f) => <FieldInput key={f.key} f={f} a={a} setA={setA} />)}</div>
        <div className="nav"><button className="btn ghost" onClick={() => go(1)}>← 문의 입력</button><button className="btn" onClick={() => go(3)}>다음: 누락 정보 확인 →</button></div>
      </div>
    </>
  );
}

/* ---------------- Step 3 ---------------- */
function emailDraft(d: Draft, a: Analysis) {
  const to = a.contact || a.company || "Sir/Madam";
  const k = d.mail.kind;
  const mm = missingOf(a);
  let subj: string, body: string;
  if (k === "ack") {
    subj = `Re: Your Inquiry – ${a.F.type?.v || "Transformer"}`;
    body = `Dear ${to},\n\nThank you for your inquiry regarding ${a.F.qty?.v || "the requested"} ${a.F.capacity?.v || ""} ${a.F.type?.v || "transformers"}. We have received your requirements and will send our quotation shortly.\n`;
  } else if (k === "free") {
    subj = "Re: Your Inquiry";
    body = `Dear ${to},\n\n${d.mail.memo || "(담당자 메모를 입력하세요)"}\n`;
  } else {
    subj = `Additional Information Required for Your Quotation – ${a.F.type?.v || "Transformer"}`;
    body = `Dear ${to},\n\nThank you for your inquiry. To prepare an accurate quotation, could you please confirm the following?\n\n` +
      (mm.length ? mm.map((f, i) => `${i + 1}. ${f.en}${a.F[f.key]?.s === "check" ? " (conflicting or ambiguous in your inquiry)" : ""}`).join("\n") : "(No missing items)") + "\n";
  }
  if (d.mail.memo && k !== "free") body += `\n${d.mail.memo}\n`;
  return { subj, body: body + "\nBest regards,\nSales Team" };
}

function Step3({ d, a, patch, setA, go, onNext }: { d: Draft; a: Analysis; patch: (p: Partial<Draft>) => void; setA: (fn: (a: Analysis) => Analysis) => void; go: (n: number) => void; onNext: () => void }) {
  const miss = missingOf(a);
  const ok = REQUIRED.length - miss.length;
  const [body, setBody] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const mail = emailDraft(d, a);
  const row = (f: FieldDef) => {
    const x = a.F[f.key];
    return (
      <div className="chk" key={f.key}>
        <b style={{ color: x?.s === "ok" ? "var(--ok)" : "var(--warn)" }}>{x?.s === "ok" ? "✓" : "!"}</b>
        <span className="l">{f.label}</span>
        <span>{x?.s === "ok" ? x.v : x?.s === "check" ? "확인 필요" : "정보 누락"}</span>
      </div>
    );
  };
  return (
    <>
      <H>견적 누락 정보 확인</H>
      <div className="card">
        <div className="row">
          <h2>견적 필수 정보 체크리스트</h2>
          <span className={`badge ${miss.length ? "b-miss" : "b-ok"}`}>정보 누락 {miss.length}</span>
          <div className="sp" /><span className="note">확인 완료 {ok} / {REQUIRED.length}</span>
        </div>
        <div className="bar" style={{ margin: "8px 0" }}><i style={{ width: `${(ok / REQUIRED.length) * 100}%` }} /></div>
        <div className="grid g2">
          <div><h3>제품 사양</h3>{SPEC_FIELDS.filter((f) => !f.optional).map(row)}</div>
          <div><h3>거래 조건</h3>{TERM_FIELDS.map(row)}</div>
        </div>
        {miss.length > 0 && (
          <>
            <h3>누락 · 확인 필요 항목 바로 입력</h3>
            <p className="note">바이어에게 확인한 값이 있으면 입력하세요. 모르는 정보는 비워 두고 아래 이메일로 요청합니다.</p>
            <div className="grid g3">{miss.map((f) => <FieldInput key={f.key} f={f} a={a} setA={setA} />)}</div>
          </>
        )}
      </div>
      <div className="card">
        <h2>영문 회신 · 추가 문의 이메일</h2>
        <p className="note">초안만 만들며 발송은 하지 않습니다.</p>
        <div className="grid g2">
          <div className="f"><label>이메일 종류</label>
            <select value={d.mail.kind} onChange={(e) => { setBody(null); patch({ mail: { ...d.mail, kind: e.target.value as Draft["mail"]["kind"] } }); }}>
              <option value="ack">견적 문의 접수 회신</option><option value="miss">누락 사양 추가 문의</option><option value="free">일반 회신</option>
            </select></div>
          <div className="f"><label>담당자 메모 (선택)</label><input value={d.mail.memo} onChange={(e) => { setBody(null); patch({ mail: { ...d.mail, memo: e.target.value } }); }} /></div>
        </div>
        <div className="row"><b>Subject: {mail.subj}</b><div className="sp" /><span className="note">{msg}</span>
          <button className="btn ghost sm" style={{ color: "var(--tx)" }} onClick={async () => { try { await navigator.clipboard.writeText(`Subject: ${mail.subj}\n\n${body ?? mail.body}`); setMsg("복사했습니다"); } catch { setMsg("복사할 수 없습니다"); } }}>제목 + 본문 복사</button></div>
        <textarea rows={10} value={body ?? mail.body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <div className="nav"><button className="btn ghost" onClick={() => go(2)}>← AI 분석 결과</button><button className="btn" onClick={onNext}>다음: 원가표 불러오기 →</button></div>
    </>
  );
}

/* ---------------- Step 4 ---------------- */
function Step4({ d, a, tables, patch, pick, go }: { d: Draft; a: Analysis; tables: CostTable[]; patch: (p: Partial<Draft>) => void; pick: (id: string | null) => void; go: (n: number) => void }) {
  const best = [...tables].sort((x, y) => score(y, a) - score(x, a));
  const c = tables.find((t) => t.id === d.ctId);
  const inc = INCOTERMS[d.incoterm];
  const isPad = /pad/i.test(a.F.type?.v ?? "");
  return (
    <>
      <H>제품별 원가표 불러오기</H>
      <div className="card">
        <p className="note">제품 · 사양에 가장 가까운 기준 원가표를 자동으로 불러왔습니다. 금액 수정은 다음 단계에서 하세요.</p>
        <div className="grid g2">
          <div className="f"><label>기준 원가표</label>
            <select value={d.ctId ?? ""} onChange={(e) => pick(e.target.value || null)}>
              <option value="">원가표 없이 직접 입력</option>
              {best.map((t, i) => <option key={t.id} value={t.id}>{i === 0 ? "★ " : ""}{t.name}</option>)}
            </select></div>
          <div className="f"><label>주문 수량</label><input type="number" min={1} value={d.qty} onChange={(e) => patch({ qty: Math.max(1, +e.target.value || 1) })} /></div>
        </div>
        {c && (
          <div className="row" style={{ margin: "6px 0" }}>
            <span className={`badge ${isPad === /pad/i.test(c.type) ? "b-ok" : "b-chk"}`}>제품 종류 {isPad === /pad/i.test(c.type) ? "일치" : "불일치"}</span>
            <span className={`badge ${parseInt(a.F.capacity?.v) === c.kva ? "b-ok" : "b-miss"}`}>용량 {parseInt(a.F.capacity?.v) === c.kva ? "일치" : `차이 (${a.F.capacity?.v || "?"} vs ${c.kva}kVA)`}</span>
            <span className="note">시연용 샘플 데이터 (가상 금액)</span>
          </div>
        )}
        <div className="f" style={{ maxWidth: 260 }}><label>인코텀즈</label>
          <select value={d.incoterm} onChange={(e) => patch({ incoterm: e.target.value })}>
            <option value="">선택</option>{Object.keys(INCOTERMS).map((k) => <option key={k}>{k}</option>)}
          </select></div>
        {inc && <p className="note">{d.incoterm} — 견적 가격에 포함: {inc[0]} · 바이어 부담: {inc[1]}</p>}
        <table>
          <thead><tr><th>구분</th><th>항목</th><th className="num">1대당</th></tr></thead>
          <tbody>
            {d.items.map((i, k) => <tr key={k}><td>{i.group}</td><td>{i.name}</td><td className="num">{krw(i.cost)}</td></tr>)}
            <tr><th colSpan={2}>단위당 총원가</th><th className="num">{krw(unitCost(d.items))}</th></tr>
            <tr><th colSpan={2}>주문 총원가 ({d.qty}대)</th><th className="num">{krw(unitCost(d.items) * d.qty)}</th></tr>
          </tbody>
        </table>
        <div className="nav"><button className="btn ghost" onClick={() => go(3)}>← 누락 정보 확인</button><button className="btn" disabled={!d.items.length} onClick={() => go(5)}>다음: 원가 수정 및 자동 계산 →</button></div>
      </div>
    </>
  );
}

/* ---------------- Step 5 ---------------- */
function Step5({ d, patch, go }: { d: Draft; patch: (p: Partial<Draft>) => void; go: (n: number) => void }) {
  return (
    <>
      <H>원가 수정 및 단가 계산</H>
      <div className="split">
        <div className="card">
          <p className="note">원가를 수정하면 단가가 자동 계산됩니다. 수정한 값은 이 견적에만 적용되며 기준 원가표는 바뀌지 않습니다.</p>
          <table>
            <thead><tr><th>구분</th><th>항목</th><th className="num">대당 원가 (KRW)</th></tr></thead>
            <tbody>
              {d.items.map((it, i) => (
                <tr key={i}><td>{it.group}</td><td>{it.name}</td>
                  <td><input className="num" type="number" value={it.cost} onChange={(e) => patch({ items: d.items.map((x, j) => (j === i ? { ...x, cost: +e.target.value || 0 } : x)) })} /></td></tr>
              ))}
            </tbody>
          </table>
          <div className="nav"><button className="btn ghost" onClick={() => go(4)}>← 원가표</button><button className="btn" onClick={() => go(6)}>다음: 견적서 확인 →</button></div>
        </div>
        <div className="card">
          <h2>단가 계산</h2>
          <div className="f"><label>이익률 (%)</label><input type="number" step="0.5" value={d.margin} onChange={(e) => patch({ margin: +e.target.value || 0 })} /></div>
          <div className="f"><label>환율 (KRW / USD)</label><input type="number" value={d.fx} onChange={(e) => patch({ fx: Math.max(1, +e.target.value || 1) })} /></div>
          <div className="f"><label>견적 유효기간 (일)</label><input type="number" value={d.validity} onChange={(e) => patch({ validity: +e.target.value || 30 })} /></div>
          <hr style={{ border: 0, borderTop: "1px solid var(--line)" }} />
          <table><tbody>
            <tr><td>단위당 총원가</td><td className="num">{krw(unitCost(d.items))}</td></tr>
            <tr><td>이익 반영 (KRW)</td><td className="num">{krw(unitCost(d.items) * (1 + d.margin / 100))}</td></tr>
            <tr><td><b>견적 단가 (USD)</b></td><td className="num"><b>{usd(unitPriceUSD(d))}</b></td></tr>
            <tr><td><b>견적 총액 ({d.qty}대)</b></td><td className="num"><b style={{ fontSize: 18, color: "var(--pri)" }}>{usd(totalUSD(d))}</b></td></tr>
          </tbody></table>
        </div>
      </div>
    </>
  );
}

/* ---------------- Step 6 ---------------- */
function Step6({ d, go, onSave }: { d: Draft; go: (n: number) => void; onSave: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const save = async () => {
    setBusy(true); setErr("");
    try { await onSave(); } catch (e) { setErr(e instanceof Error ? e.message : "저장 실패"); setBusy(false); }
  };
  return (
    <>
      <H>영문 견적서 확인</H>
      <div className="card">
        <QuotePaper q={buildQuote(d)} />
        {err && <p className="err">{err}</p>}
        <div className="nav"><button className="btn ghost" onClick={() => go(5)}>← 원가 · 단가 계산</button><button className="btn" disabled={busy} onClick={save}>{busy && <span className="spin" />}견적 저장 · PDF 단계 →</button></div>
      </div>
    </>
  );
}

/* ---------------- Step 7 ---------------- */
function Step7({ d, markExported, reset }: { d: Draft; markExported: (no: string) => Promise<void>; reset: () => void }) {
  const q = buildQuote(d);
  const [msg, setMsg] = useState("");
  return (
    <>
      <H>PDF 다운로드</H>
      <div className="card">
        <p>견적 <b>{q.no}</b>이(가) 저장되었습니다. 총액 <b>{usd(q.total)}</b></p>
        <div className="row">
          <button className="btn" onClick={async () => {
            setMsg("PDF 생성 중…");
            try {
              await downloadQuotePdf(q);
              await markExported(q.no);
              setMsg("PDF를 내려받았습니다");
            } catch (e) { setMsg(e instanceof Error ? e.message : "PDF 생성 실패"); }
          }}>PDF 다운로드</button>
          <button className="btn ghost" style={{ color: "var(--tx)" }} onClick={async () => { try { await navigator.clipboard.writeText(quoteText(q)); setMsg("복사했습니다"); } catch { setMsg("복사할 수 없습니다"); } }}>텍스트 복사</button>
          <Link className="btn ghost" style={{ color: "var(--tx)" }} href="/quotes">견적 이력 보기</Link>
          <button className="btn ghost" style={{ color: "var(--tx)" }} onClick={reset}>새 견적 작성</button>
          <span className="note">{msg}</span>
        </div>
      </div>
      <div className="card"><QuotePaper q={q} /></div>
    </>
  );
}
