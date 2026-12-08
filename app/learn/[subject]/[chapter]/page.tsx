"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getSubject } from "@/lib/content";
import { findChapter } from "@/lib/courses";
import { LessonView } from "@/components/LessonView";
import { OfficialMaterial } from "@/components/OfficialMaterial";
import { Card, Badge } from "@/components/ui";
import { loadProgress } from "@/lib/progress";
import type { OfficialChapter, SubjectCode } from "@/lib/types";

export default function ChapterPage() {
  const params = useParams<{ subject: string; chapter: string }>();
  const subjectId = params.subject as SubjectCode;
  const chapter = findChapter(subjectId, params.chapter);
  const subject = getSubject(subjectId);
  const lessons = useMemo(() => chapter?.topics.flatMap((t) => t.lessons) ?? [], [chapter]);
  const [active, setActive] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [official, setOfficial] = useState<OfficialChapter | null>(null);
  const [officialLoading, setOfficialLoading] = useState(true);

  useEffect(() => {
    setCompleted(loadProgress().completedChapters);
    const refresh = () => setCompleted(loadProgress().completedChapters);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("storage", refresh); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setOfficialLoading(true);
    fetch(`/api/course-content?subject=${encodeURIComponent(subjectId)}&chapter=${encodeURIComponent(params.chapter)}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) return null;
        const d = await r.json();
        return (d.officialChapter ?? null) as OfficialChapter | null;
      })
      .then((data) => { if (!cancelled) setOfficial(data); })
      .catch(() => { if (!cancelled) setOfficial(null); })
      .finally(() => { if (!cancelled) setOfficialLoading(false); });
    return () => { cancelled = true; };
  }, [subjectId, params.chapter]);

  if (!chapter && officialLoading) {
    return <Card><p className="text-sm text-slate-500">Loading the uploaded material…</p></Card>;
  }

  if (!chapter && !official) {
    return (
      <Card>
        <p className="font-semibold">Chapter not found.</p>
        <p className="mt-1 text-sm text-slate-500">If this chapter is in your official syllabus, upload the official syllabus and textbook in <Link href="/admin" className="text-brand-700 underline">Admin</Link> and choose this subject. Nothing is invented.</p>
        <p className="mt-3"><Link href={`/subjects/${params.subject}`} className="text-brand-700 underline">← Back to {subject?.name.en ?? params.subject}</Link></p>
      </Card>
    );
  }

  if (!chapter && official) {
    return (
      <div className="space-y-4">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link href={`/subjects/${subjectId}`} className="hover:text-brand-700">{subject?.name.en ?? subjectId}</Link>
          <span aria-hidden>/</span>
          <span className="font-medium text-slate-800">{official.title}</span>
          <Badge tone="green">official upload</Badge>
        </nav>
        <OfficialMaterial chapter={official} />
        <p className="text-sm"><Link href={`/subjects/${subjectId}`} className="text-brand-700 underline">← Back to {subject?.name.en ?? subjectId}</Link></p>
      </div>
    );
  }

  if (!chapter || lessons.length === 0) {
    return (
      <div className="space-y-4">
        {official && <OfficialMaterial chapter={official} />}
        <Card>
          <p className="font-semibold">This chapter has no starter lesson yet.</p>
          <p className="mt-1 text-sm text-slate-500">The official material above is still available. Add more material in <Link href="/admin" className="text-brand-700 underline">Admin</Link> or ask the AI teacher.</p>
          <p className="mt-3"><Link href={`/subjects/${params.subject}`} className="text-brand-700 underline">← Back to {subject?.name.en ?? params.subject}</Link></p>
        </Card>
      </div>
    );
  }

  const lesson = lessons[Math.min(active, lessons.length - 1)];
  const isDone = completed.includes(chapter.id);
  const allQuestions = lessons.flatMap((l) => [...l.easyPractice, ...l.shortTest, ...l.boardQuestions, ...l.previousYearQuestions]);

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <Link href={`/subjects/${subjectId}`} className="hover:text-brand-700">{subject?.name.en ?? subjectId}</Link>
        <span aria-hidden>/</span>
        <span className="font-medium text-slate-800">{chapter.title.en}</span>
        {isDone && <Badge tone="green">completed</Badge>}
      </nav>

      {official && <OfficialMaterial chapter={official} compact />}

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0">
          <LessonView lesson={lesson} chapterId={chapter.id} chapterTitle={chapter.title.en} />

          {lessons.length > 1 && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold disabled:opacity-40"
                disabled={active === 0}
                onClick={() => setActive((a) => Math.max(0, a - 1))}
              >← Previous lesson</button>
              <span className="text-xs text-slate-500">Lesson {active + 1} of {lessons.length}</span>
              <button
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                disabled={active >= lessons.length - 1}
                onClick={() => setActive((a) => Math.min(lessons.length - 1, a + 1))}
              >Next lesson →</button>
            </div>
          )}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-32 lg:self-start">
          <Card>
            <h2 className="font-bold">Chapter overview</h2>
            <p className="mt-1 text-xs text-slate-500">{chapter.number}. {chapter.title.en} · {lessons.length} lesson{lessons.length === 1 ? "" : "s"} · {allQuestions.length} questions</p>
            <ol className="mt-3 space-y-1 text-sm">
              {lessons.map((l, i) => (
                <li key={l.id}>
                  <button
                    onClick={() => setActive(i)}
                    className={`w-full rounded-lg px-3 py-2 text-left ${i === active ? "bg-brand-50 font-semibold text-brand-700" : "hover:bg-slate-50"}`}
                  >
                    {i + 1}. {l.title.en}
                  </button>
                </li>
              ))}
            </ol>
          </Card>
          <Card className={official ? "bg-green-50 text-xs text-green-900" : "bg-amber-50 text-xs text-amber-900"}>
            <p className="font-semibold">Source</p>
            {official ? (
              <p className="mt-1">Official uploaded material is shown above with its document and page citations. The lesson below is clearly-labelled starter content, not the official textbook.</p>
            ) : (
              <p className="mt-1">Starter lesson (not official). Upload the official textbook in Admin and assign this subject to show its pages here and give the AI teacher a citable source.</p>
            )}
          </Card>
          <Card>
            <p className="text-sm font-semibold">Study tools</p>
            <div className="mt-2 space-y-2 text-sm">
              <Link className="block text-brand-700 underline" href={`/teacher?subject=${subjectId}&chapter=${encodeURIComponent(chapter.title.en)}`}>Ask about this chapter →</Link>
              <Link className="block text-brand-700 underline" href={`/tests?subject=${subjectId}`}>Take a quiz →</Link>
              <Link className="block text-brand-700 underline" href="/revision">Make flashcards →</Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
