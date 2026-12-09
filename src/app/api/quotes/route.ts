import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { quoteData, toQuote } from "@/lib/db";
import type { Quote } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await prisma.quote.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(rows.map(toQuote));
}

/** 견적 저장(같은 견적번호면 덮어쓰기, 발행 여부는 유지) */
export async function POST(req: Request) {
  const q = (await req.json()) as Quote;
  if (!q?.no) return NextResponse.json({ error: "견적번호가 없습니다." }, { status: 400 });
  const data = quoteData(q);
  const { exported: _keep, ...update } = data;
  void _keep;
  const row = await prisma.quote.upsert({ where: { no: q.no }, create: { no: q.no, ...data }, update });
  return NextResponse.json(toQuote(row));
}
