import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeed, tableData, toTable } from "@/lib/db";
import type { CostTable } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeed();
  const rows = await prisma.costTable.findMany({ orderBy: [{ type: "asc" }, { kva: "asc" }, { name: "asc" }] });
  return NextResponse.json(rows.map(toTable));
}

export async function POST(req: Request) {
  const t = (await req.json()) as CostTable;
  const row = await prisma.costTable.create({ data: tableData(t) });
  return NextResponse.json(toTable(row));
}
