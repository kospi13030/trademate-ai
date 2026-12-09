"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAVS = [
  ["/", "대시보드"],
  ["/quotes/new", "신규 견적 작성"],
  ["/quotes", "견적 이력"],
  ["/cost-tables", "제품별 원가표"],
] as const;

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const links = NAVS.map(([href, label]) => (
    <Link key={href} href={href} className={path === href ? "on" : ""}>
      {label}
    </Link>
  ));
  return (
    <>
      <aside>
        <Link className="logo" href="/">
          <i>T</i>
          <span>
            <b>TradeMate AI</b>
            <small>AI EXPORT QUOTATION MANAGEMENT</small>
          </span>
        </Link>
        <nav>
          <p>Menu</p>
          {links}
        </nav>
        <div className="tip">
          <b>AI 견적 도우미</b>문의 분석 → 원가 계산 → 영문 견적서 PDF까지 한 번에 진행합니다.
        </div>
      </aside>
      <div className="mbar">{links}</div>
      <main>{children}</main>
    </>
  );
}
