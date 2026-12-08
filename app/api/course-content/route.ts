import { NextRequest, NextResponse } from "next/server";
import { SUBJECTS } from "@/lib/content";
import { chaptersFor, findChapter } from "@/lib/courses";
import {
  getOfficialChapter,
  getOfficialChapterSummaries,
  getOfficialForStarterChapter,
} from "@/lib/course-source";
import type { SubjectCode } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Public course reader data. Starter chapters stay in lib/courses.ts; this
 * route adds the administrator's processed uploads for one subject.
 *
 * GET /api/course-content?subject=english
 * GET /api/course-content?subject=english&chapter=official-...
 * GET /api/course-content?subject=english&chapter=<starter-chapter-id>
 */
export async function GET(req: NextRequest) {
  const subject = req.nextUrl.searchParams.get("subject") ?? "";
  if (!SUBJECTS.some((s) => s.id === subject)) {
    return NextResponse.json({ error: "Unknown subject." }, { status: 400 });
  }
  const subjectId = subject as SubjectCode;
  const chapterId = req.nextUrl.searchParams.get("chapter");

  if (!chapterId) {
    const officialChapters = await getOfficialChapterSummaries(subjectId);
    return NextResponse.json({
      subjectId,
      starterChapterCount: chaptersFor(subjectId).length,
      officialChapters,
    }, { headers: { "Cache-Control": "no-store" } });
  }

  if (chapterId.startsWith("official-")) {
    const officialChapter = await getOfficialChapter(subjectId, chapterId);
    if (!officialChapter) return NextResponse.json({ error: "Official chapter not found." }, { status: 404 });
    return NextResponse.json({ subjectId, officialChapter }, { headers: { "Cache-Control": "no-store" } });
  }

  const starter = findChapter(subjectId, chapterId);
  if (!starter) return NextResponse.json({ error: "Chapter not found." }, { status: 404 });
  const officialChapter = await getOfficialForStarterChapter(subjectId, starter.id);
  return NextResponse.json({
    subjectId,
    starterChapter: { id: starter.id, number: starter.number, title: starter.title.en },
    officialChapter,
  }, { headers: { "Cache-Control": "no-store" } });
}
