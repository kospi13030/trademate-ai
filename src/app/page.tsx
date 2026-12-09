"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCostTables, useQuotes } from "@/lib/data";
import { usd } from "@/lib/calc";
import { STEPS } from "@/lib/fields";
import QuoteTable from "@/components/QuoteTable";

export default function Dashboard() {
  const router = useRouter();
  const { quotes, error } = useQuotes();
  const { tables } = useCostTables();
  const qs = quotes ?? [];
  const now = new Date();
  const month = qs.filter((q) => {
    const d = new Date(q.at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const published = qs.filter((q) => q.exported).length;

  return (
    <>
      <div className="eyebrow">Dashboard</div>
      <h1>해외 견적 현황</h1>
      <p className="sub">바이어 문의 분석부터 원가 계산, 영문 견적서 PDF까지 — 견적 업무를 한눈에 확인하고 바로 시작하세요.</p>

      {error && <p className="err">DB 연결 오류: {error}</p>}
      <div className="hero">
        <div className="main">
          <div className="eyebrow" style={{ color: "#7dd3fc" }}>New Quotation</div>
          <h2 style={{ fontSize: 20, marginTop: 4 }}>신규 견적 작성</h2>
          <div style={{ fontSize: 12, opacity: 0.8 }}>바이어 이메일이나 RFQ를 붙여넣으면 7단계로 견적서까지 완성합니다.</div>
          <ol>
            {STEPS.map((s, i) => (
              <li key={s}><span>{i + 1}</span>{s}</li>
            ))}
          </ol>
          <Link className="btn white" href="/quotes/new">견적 시작하기 →</Link>
        </div>
        <div className="card stat">
          <div className="k">전체 견적 작성</div>
          <div className="v">{qs.length}<small> 건</small></div>
          <hr style={{ border: 0, borderTop: "1px solid var(--line)" }} />
          <div className="k">이번 달 견적</div>
          <div className="v">{month.length}<small> 건</small></div>
          <div className="note">{usd(month.reduce((s, q) => s + q.total, 0))}</div>
        </div>
        <div className="card stat">
          <div className="k">견적서 PDF 발행</div>
          <div className="v">{published}<small> 건</small></div>
          <div className="note">발행률 {qs.length ? Math.round((published / qs.length) * 100) : 0}%</div>
          <hr style={{ border: 0, borderTop: "1px solid var(--line)" }} />
          <Link href="/cost-tables">
            <div className="k">등록된 원가표</div>
            <div className="v">{tables?.length ?? 0}<small> 건</small></div>
            <div className="note">제품별 원가표 관리 →</div>
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="row">
          <div>
            <h2>최근 견적</h2>
            <div className="note">최근에 저장한 견적 {Math.min(6, qs.length)}건</div>
          </div>
          <div className="sp" />
          <Link className="btn ghost sm" href="/quotes">전체 견적 이력 →</Link>
        </div>
        <QuoteTable list={qs.slice(0, 6)} onOpen={(no) => router.push(`/quotes?open=${no}`)} />
      </div>
    </>
  );
}
