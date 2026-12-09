# TradeMate AI

해외 바이어 문의(RFQ) → AI 사양 분석 → 누락 정보 확인 → 원가표 → 단가 계산 → 영문 견적서 PDF.
Next.js 16 (App Router) · TypeScript · `@anthropic-ai/sdk` · `pdf-lib`

```bash
npm install
npm run db:push         # dev.db 생성
cp .env.example .env     # ANTHROPIC_API_KEY 입력 (없으면 규칙 기반 데모 분석)
npm run dev              # http://localhost:3000
```

- `POST /api/analyze` — Claude(tool use)로 사양·거래조건 추출. PDF 첨부 지원. 키가 없거나 호출 실패 시 `src/lib/rules.ts` 규칙 분석으로 대체
- `POST /api/pdf` — 견적 JSON → A4 영문 견적서 PDF
- 견적 이력 · 원가표는 Prisma 7 + SQLite(`dev.db`)에 저장 (`/api/quotes`, `/api/cost-tables`). 원가표가 비어 있으면 첫 조회 때 기본 13종을 자동 입력. 작성 중 초안만 브라우저 localStorage
- Vercel 배포 시에는 SQLite 파일이 유지되지 않으므로 `prisma/schema.prisma`의 provider를 postgresql로 바꾸고 어댑터를 교체해야 함
- 원가표 금액은 시연용 가상 데이터
