import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { analyzeRules, makeSummary } from "@/lib/rules";
import { ALL_FIELDS } from "@/lib/fields";
import type { Analysis, FieldState } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const fieldProps = Object.fromEntries(
  ALL_FIELDS.map((f) => [
    f.key,
    {
      type: "object",
      description: `${f.label}. value는 문의에 적힌 값만. 없으면 빈 문자열과 status=missing. 서로 충돌하거나 모호하면 빈 문자열과 status=check.`,
      properties: {
        value: { type: "string" },
        status: { type: "string", enum: ["ok", "missing", "check"] },
      },
      required: ["value", "status"],
    },
  ])
);

const TOOL = {
  name: "record_analysis",
  description: "바이어 문의에서 추출한 견적 사양과 거래 조건을 기록한다.",
  input_schema: {
    type: "object" as const,
    properties: {
      company: { type: "string" },
      contact: { type: "string" },
      country: { type: "string" },
      email: { type: "string" },
      other: { type: "string", description: "위 항목에 없는 기타 사양. 한 줄에 하나." },
      summary: { type: "string", description: "한국어 한두 문장 요약. 누락·확인 필요 항목 언급." },
      fields: { type: "object", properties: fieldProps, required: ALL_FIELDS.map((f) => f.key) },
    },
    required: ["company", "contact", "country", "email", "other", "summary", "fields"],
  },
};

const SYSTEM = `You extract quotation requirements for transformer exports from buyer RFQ emails.
Rules: never invent information. If something is absent, value="" and status="missing". If a value is ambiguous or conflicting (e.g. two different capacities, "copper or aluminum"), value="" and status="check". Optional field "connection" (vector group): if absent use status "missing" too.
Use compact values with units, e.g. "300 kVA", "10 Units", "34.5 kV", "480Y/277 V", "60 Hz", "3 Phase", "Copper (Cu)", "Loop", "FOB Busan". Fields: ${ALL_FIELDS.map((f) => f.key).join(", ")}.
Write the summary in Korean.`;

export async function POST(req: Request) {
  const { text = "", pdfBase64 } = (await req.json()) as { text?: string; pdfBase64?: string };
  if (!text.trim() && !pdfBase64) return NextResponse.json({ error: "문의 내용이 비어 있습니다." }, { status: 400 });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return NextResponse.json({ analysis: analyzeRules(text), note: "ANTHROPIC_API_KEY가 없어 규칙 기반 데모 분석을 사용했습니다." });
  }

  try {
    const client = new Anthropic({ apiKey: key });
    const content: Anthropic.ContentBlockParam[] = [];
    if (pdfBase64) content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: pdfBase64 } });
    content.push({ type: "text", text: text.trim() ? `Buyer inquiry:\n\n${text}` : "Analyze the attached buyer inquiry." });

    const res = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 2000,
      system: SYSTEM,
      tools: [TOOL],
      tool_choice: { type: "tool", name: TOOL.name },
      messages: [{ role: "user", content }],
    });

    const block = res.content.find((b) => b.type === "tool_use");
    if (!block || block.type !== "tool_use") throw new Error("AI 응답에 분석 결과가 없습니다.");
    const input = block.input as {
      company: string; contact: string; country: string; email: string; other: string; summary: string;
      fields: Record<string, { value: string; status: FieldState["s"] }>;
    };

    const F: Record<string, FieldState> = {};
    for (const f of ALL_FIELDS) {
      const x = input.fields?.[f.key];
      const v = (x?.value ?? "").trim();
      let s: FieldState["s"] = v ? "ok" : x?.status === "check" ? "check" : "missing";
      if (!v && f.optional) s = "none";
      F[f.key] = { v, s };
    }
    const analysis: Analysis = {
      company: input.company ?? "", contact: input.contact ?? "", country: input.country ?? "",
      email: input.email ?? "", other: input.other ?? "", summary: input.summary || "", F, source: "ai",
    };
    if (!analysis.summary) analysis.summary = makeSummary(analysis);
    return NextResponse.json({ analysis });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "AI 분석 실패";
    // 실패 시에도 흐름이 끊기지 않도록 규칙 기반 결과를 함께 돌려준다.
    return NextResponse.json({ analysis: analyzeRules(text), note: `AI 호출 실패(${msg}) — 규칙 기반 분석으로 대체했습니다.` });
  }
}
