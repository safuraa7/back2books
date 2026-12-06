import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { analyzePapers, type RawPaper } from "@/lib/pyq";
import { rateLimit } from "@/lib/ratelimit";
import type { UploadedDocument, Question, SubjectCode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit("pyq:" + ip, 30, 60_000).ok) return NextResponse.json({ error: "Rate limit" }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  const academicYear = body.academicYear as string | undefined;
  const subjectId = body.subjectId as SubjectCode | undefined;

  const store = getStore();
  const docs = await store.read<UploadedDocument>("documents");
  const papers = docs.filter((d) =>
    (d.kind === "previous-paper" || d.kind === "model-paper") &&
    (!academicYear || d.academicYear === academicYear) && (!subjectId || !d.subjectId || d.subjectId === subjectId));

  const rawPapers: RawPaper[] = papers.map((d) => ({ documentId: d.id, title: d.title, year: d.paperYear, subjectId: d.subjectId, text: d.extractedText ?? "" }));

  // teacher-provided important questions = those flagged teacher + previously added
  const teacherQs = (await store.read<Question>("teacher-questions").catch(() => [] as Question[])).filter((q) => !subjectId || q.subjectId === subjectId);

  // official weightage only from uploaded marking-scheme/syllabus; never fabricated
  const officialWeightage = null;

  const analysis = analyzePapers({ papers: rawPapers, officialWeightage, teacherImportantQuestions: teacherQs });
  return NextResponse.json({ analysis, papersAnalyzed: rawPapers.length });
}
