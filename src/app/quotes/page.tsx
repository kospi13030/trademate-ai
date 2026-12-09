"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuotes } from "@/lib/data";
import { quoteText } from "@/lib/calc";
import { downloadQuotePdf } from "@/lib/download";
import QuoteTable from "@/components/QuoteTable";
import QuotePaper from "@/components/QuotePaper";

function History() {
  const { quotes, markExported, remove } = useQuotes();
  const params = useSearchParams();
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const o = params.get("open");
    if (o) setOpen(o);
  }, [params]);

  const list = quotes ?? [];
  const q = list.find((x) => x.no === open);

  const copy = async () => {
    if (!q) return;
    try { await navigator.clipboard.writeText(quoteText(q)); setMsg("복사했습니다"); } catch { setMsg("복사할 수 없습니다"); }
  };
  const pdf = async () => {
    if (!q) return;
    setMsg("PDF 생성 중…");
    try {
      await downloadQuotePdf(q);
      await markExported(q.no);
      setMsg("PDF를 내려받았습니다");
    } catch (e) { setMsg(e instanceof Error ? e.message : "PDF 생성 실패"); }
  };

  return (
    <>
      <div className="eyebrow">History</div>
      <h1>견적 이력</h1>
      <p className="sub">저장한 견적을 확인하고 PDF를 다시 내려받을 수 있습니다.</p>
      <div className="card"><QuoteTable list={list} onOpen={setOpen} /></div>
      {q && (
        <div className="card">
          <div className="row">
            <h2>{q.no}</h2>
            <div className="sp" />
            <span className="note">{msg}</span>
            <button className="btn sm" onClick={pdf}>PDF 다운로드</button>
            <button className="btn ghost sm" onClick={copy}>텍스트 복사</button>
            <button className="btn ghost sm" onClick={async () => { await remove(q.no); setOpen(null); }}>삭제</button>
          </div>
          <QuotePaper q={q} />
        </div>
      )}
    </>
  );
}

export default function Page() {
  return <Suspense><History /></Suspense>;
}
