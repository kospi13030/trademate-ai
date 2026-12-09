import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toQuote } from "@/lib/db";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ no: string }> };

/** PDF 발행 표시 */
export async function PATCH(req: Request, { params }: Ctx) {
  const { no } = await params;
  const { exported } = (await req.json()) as { exported?: boolean };
  try {
    const row = await prisma.quote.update({ where: { no }, data: { exported: exported ?? true } });
    return NextResponse.json(toQuote(row));
  } catch {
    return NextResponse.json({ error: "견적을 찾을 수 없습니다." }, { status: 404 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { no } = await params;
  await prisma.quote.deleteMany({ where: { no } });
  return NextResponse.json({ ok: true });
}
