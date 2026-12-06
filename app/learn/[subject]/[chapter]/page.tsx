"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { seedFoundationMaths, getSubject } from "@/lib/content";
import { LessonView } from "@/components/LessonView";
import { Card } from "@/components/ui";

export default function ChapterPage() {
  const params = useParams<{ subject: string; chapter: string }>();
  const chapters = seedFoundationMaths();
  const chapter = chapters.find((c) => c.id === params.chapter);
  const subject = getSubject((params.subject as any) ?? "maths");
  const lesson = chapter?.topics[0]?.lessons[0];

  if (!chapter || !lesson) {
    return <Card><p className="font-semibold">Chapter not found in starter content.</p><p className="mt-1 text-sm text-slate-500">If this chapter is in your official syllabus, upload the official syllabus + textbook in <Link href="/admin" className="text-brand-700 underline">Admin</Link>. Nothing is invented.</p><p className="mt-3"><Link href={`/subjects/${params.subject}`} className="text-brand-700 underline">← Back to {subject?.name.en ?? params.subject}</Link></p></Card>;
  }

  return (
    <div>
      <p className="mb-3 text-sm"><Link href={`/subjects/${params.subject}`} className="text-brand-700">← {subject?.name.en ?? params.subject}</Link></p>
      <LessonView lesson={lesson} chapterId={chapter.id} chapterTitle={chapter.title.en} />
    </div>
  );
}
