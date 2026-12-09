"use client";
import type { Quote } from "@/lib/types";
import { usd } from "@/lib/calc";

export default function QuoteTable({ list, onOpen }: { list: Quote[]; onOpen: (no: string) => void }) {
  if (!list.length)
    return <p className="note" style={{ padding: "24px 0", textAlign: "center" }}>저장된 견적이 없습니다. 신규 견적을 작성해 보세요.</p>;
  return (
    <table>
      <thead>
        <tr>
          <th>견적번호</th><th>바이어</th><th>제품</th><th className="num">견적 금액</th><th>작성일</th>
        </tr>
      </thead>
      <tbody>
        {list.map((q) => (
          <tr key={q.no} className="click" onClick={() => onOpen(q.no)}>
            <td>{q.no}</td>
            <td>{q.buyer}</td>
            <td>{q.product}</td>
            <td className="num">{usd(q.total)}</td>
            <td>{new Date(q.at).toLocaleDateString("ko-KR")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
