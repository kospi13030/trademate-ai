import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tableData, toTable } from "@/lib/db";
import type { CostTable } from "@/lib/types";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const t = (await req.json()) as CostTable;
  try {
    const row = await prisma.costTable.update({ where: { id }, data: tableData(t) });
    return NextResponse.json(toTable(row));
  } catch {
    return NextResponse.json({ error: "원가표를 찾을 수 없습니다." }, { status: 404 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await prisma.costTable.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
