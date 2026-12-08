import { NextRequest, NextResponse } from "next/server";
import { askTeacher, type TeacherMode, type TeacherRequest } from "@/lib/ai/teacher";
import { getStore } from "@/lib/store";
import { rateLimit } from "@/lib/ratelimit";
import type { UploadedDocument } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit("teacher:" + ip, 60, 60_000).ok) return NextResponse.json({ error: "Rate limit. Please slow down." }, { status: 429 });
  try {
    const body = (await req.json()) as Partial<TeacherRequest> & { message?: string };
    const message = (body.message ?? "").toString().slice(0, 4000);
    if (!message.trim()) return NextResponse.json({ error: "Empty message" }, { status: 400 });

    const documents = await getStore().read<UploadedDocument>("documents");
    const chunks = documents.filter((d) => d.status === "processed" || d.status === "needs-review").flatMap((d) => d.chunks);
    const history = Array.isArray(body.history)
      ? body.history.filter((h) => h && (h.role === "user" || h.role === "teacher") && typeof h.text === "string").slice(-6)
      : [];
    const answer = await askTeacher({
      message,
      mode: (body.mode as TeacherMode) ?? "simple",
      lang: body.lang, level: body.level, subject: body.subject, academicYear: body.academicYear,
      stillConfused: body.stillConfused, chunks, docs: documents, answerCheck: body.answerCheck, history,
      attachedText: typeof body.attachedText === "string" ? body.attachedText.slice(0, 12000) : undefined,
      attachedName: typeof body.attachedName === "string" ? body.attachedName.slice(0, 120) : undefined,
    });
    return NextResponse.json(answer);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
