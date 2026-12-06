import { NextRequest, NextResponse } from "next/server";
import { gradeAnswer, type GradeInput } from "@/lib/ai/answer-grade";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit("answer:" + ip, 60, 60_000).ok) return NextResponse.json({ error: "Rate limit" }, { status: 429 });
  try {
    const body = (await req.json()) as Partial<GradeInput>;
    const input: GradeInput = {
      question: (body.question ?? "").toString().slice(0, 4000),
      studentAnswer: (body.studentAnswer ?? "").toString().slice(0, 8000),
      marks: typeof body.marks === "number" ? body.marks : 2,
      expectedKeywords: body.expectedKeywords, officialAnswer: body.officialAnswer, markingScheme: body.markingScheme, expectsDiagram: body.expectsDiagram,
    };
    return NextResponse.json({ feedback: gradeAnswer(input) });
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 500 }); }
}
