import type { Quote } from "@/lib/types";
import { usd } from "@/lib/calc";

const n2 = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function QuotePaper({ q }: { q: Quote }) {
  return (
    <div className="paper">
      <div className="hd">
        <div>
          <h2>QUOTATION</h2>
          <div>TradeMate AI Export Sales</div>
        </div>
        <div style={{ textAlign: "right" }}>
          No. {q.no}
          <br />
          Date: {q.at.slice(0, 10)}
          <br />
          Valid for {q.validity} days
        </div>
      </div>
      <p>
        <b>To:</b> {q.buyer}
        {q.contact && ` / Attn: ${q.contact}`}
        {q.country && `, ${q.country}`}
      </p>
      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th className="num">Qty</th>
            <th className="num">Unit Price (USD)</th>
            <th className="num">Amount (USD)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              {q.desc.map((d, i) => (
                <div key={i}>{d}</div>
              ))}
            </td>
            <td className="num">{q.qty}</td>
            <td className="num">{n2(q.unit)}</td>
            <td className="num">{n2(q.total)}</td>
          </tr>
          <tr>
            <td colSpan={3} className="num">
              <b>TOTAL ({q.incoterm})</b>
            </td>
            <td className="num">
              <b>{usd(q.total)}</b>
            </td>
          </tr>
        </tbody>
      </table>
      <p>
        <b>Terms</b>
        <br />
        Incoterms: {q.incoterm}
        <br />
        Payment: {q.payment}
        <br />
        Delivery: {q.delivery}
        <br />
        Validity: {q.validity} days from the date of quotation
      </p>
    </div>
  );
}
