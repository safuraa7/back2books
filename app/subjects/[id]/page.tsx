"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getSubject } from "@/lib/content";
import { chaptersFor, COURSE_THEME } from "@/lib/courses";
import { Card, Badge, Button } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import { loc } from "@/lib/i18n";
import { loadProgress } from "@/lib/progress";
import type { OfficialChapterSummary, SubjectCode } from "@/lib/types";

export default function SubjectPage() {
  const params = useParams<{ id: string }>();
  const { settings } = useSettings();
  const subjectId = params.id as SubjectCode;
  const subject = getSubject(subjectId);
  const chapters = useMemo(() => chaptersFor(subjectId), [subjectId]);
  const theme = COURSE_THEME[subjectId] ?? COURSE_THEME.maths;
  const [completed, setCompleted] = useState<string[]>([]);
  const [official, setOfficial] = useState<OfficialChapterSummary[]>([]);
  const [officialLoading, setOfficialLoading] = useState(true);

  useEffect(() => {
    setCompleted(loadProgress().completedChapters);
    const onStorage = () => setCompleted(loadProgress().completedChapters);
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setOfficialLoading(true);
    fetch(`/api/course-content?subject=${encodeURIComponent(subjectId)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (!cancelled && Array.isArray(d.officialChapters)) setOfficial(d.officialChapters); })
      .catch(() => { if (!cancelled) setOfficial([]); })
      .finally(() => { if (!cancelled) setOfficialLoading(false); });
    return () => { cancelled = true; };
  }, [subjectId]);

  if (!subject) {
    return (
      <Card>
        <p className="font-semibold">Subject not found.</p>
        <Link href="/subjects" className="mt-2 inline-block text-brand-700 underline">← All subjects</Link>
      </Card>
    );
  }

  const done = chapters.filter((c) => completed.includes(c.id)).length;
  const pct = chapters.length ? (done / chapters.length) * 100 : 0;
  const totalLessons = chapters.reduce((a, c) => a + c.topics.reduce((b, t) => b + t.lessons.length, 0), 0);
  const next = chapters.find((c) => !completed.includes(c.id)) ?? chapters[0];
  const officialForStarter = new Map(
    official.filter((o) => o.starterChapterId).map((o) => [o.starterChapterId as string, o]),
  );

  return (
    <div className="space-y-6">
      <section className={`overflow-hidden rounded-3xl bg-gradient-to-br ${theme.gradient} p-6 text-white shadow-sm sm:p-8`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/80">Course · Telangana SSC Class 10</p>
            <h1 className="mt-1 flex items-center gap-3 text-3xl font-bold sm:text-4xl">
              <span aria-hidden>{subject.icon}</span> {loc(subject.name, settings.interfaceLang)}
            </h1>
            <p className="mt-2 text-white/90">{loc(subject.description, settings.interfaceLang)}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm text-white/90">
              <span className="rounded-full bg-white/15 px-3 py-1">{chapters.length} chapters</span>
              <span className="rounded-full bg-white/15 px-3 py-1">{totalLessons} lessons</span>
              {official.length > 0 && <span className="rounded-full bg-green-400/30 px-3 py-1 font-semibold">{official.length} official upload{official.length === 1 ? "" : "s"}</span>}
              <span className="rounded-full bg-white/15 px-3 py-1">4 languages</span>
            </div>
          </div>
          <div className="w-full max-w-xs rounded-2xl bg-white/15 p-4 backdrop-blur">
            <p className="text-sm font-semibold">Your progress</p>
            <p className="mt-1 text-3xl font-bold">{Math.round(pct)}%</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-xs text-white/80">{done} of {chapters.length} chapters complete</p>
            {next && (
              <Link href={`/learn/${subject.id}/${next.id}`} className="mt-3 inline-flex rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-900 hover:bg-white/90">
                {done ? "Continue learning →" : "Start chapter 1 →"}
              </Link>
            )}
          </div>
        </div>
      </section>

      {(officialLoading || official.length > 0) && (
        <section className="rounded-3xl border border-green-200 bg-green-50/70 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-green-700">Official uploads</p>
              <h2 className="mt-1 text-xl font-bold text-green-950">Material uploaded for this course</h2>
              <p className="mt-1 max-w-3xl text-sm text-green-900">
                These pages come from files an administrator uploaded. They are the primary source for this subject and are shown with their original page numbers.
              </p>
            </div>
            <Badge tone="green">{officialLoading ? "checking…" : `${official.length} published`}</Badge>
          </div>

          {officialLoading ? (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-green-100/70" />)}
            </div>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {official.map((o) => {
                const starter = o.starterChapterId ? chapters.find((c) => c.id === o.starterChapterId) : undefined;
                return (
                  <Link key={o.id} href={o.starterChapterId ? `/learn/${subject.id}/${o.starterChapterId}` : `/learn/${subject.id}/${o.id}`} className="block">
                    <div className="flex h-full flex-col rounded-2xl border border-green-200 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-900">{o.number ? `${o.number}. ` : ""}{o.title}</p>
                        <Badge tone="green">official</Badge>
                      </div>
                      {o.preview && <p className="mt-2 line-clamp-3 text-sm text-slate-600">{o.preview}</p>}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <Badge tone="slate">{o.documentCount} file{o.documentCount === 1 ? "" : "s"}</Badge>
                        <Badge tone="blue">{o.sectionCount} page{o.sectionCount === 1 ? "" : "s"}/sections</Badge>
                        {starter && <Badge tone="purple">merged into “{starter.title.en}”</Badge>}
                      </div>
                      <p className="mt-3 text-sm font-semibold text-green-700">Read the official pages →</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Course content</h2>
            <span className="text-xs text-slate-500">{official.length > 0 ? "Official readings + starter lessons" : "Starter lessons · add official uploads in Admin"}</span>
          </div>
          {chapters.length === 0 ? (
            <Card>
              <p className="font-semibold">No chapters yet</p>
              <p className="mt-1 text-sm text-slate-600">Upload the official syllabus and textbook in Admin to populate this course.</p>
              <Link href="/admin" className="mt-3 inline-block"><Button>Upload official material</Button></Link>
            </Card>
          ) : (
            <div className="space-y-2">
              {chapters.map((c) => {
                const lessons = c.topics.reduce((a, t) => a + t.lessons.length, 0);
                const qs = c.topics.reduce((a, t) => a + t.lessons.reduce((b, l) => b + l.easyPractice.length + l.shortTest.length, 0), 0);
                const isDone = completed.includes(c.id);
                const officialMatch = officialForStarter.get(c.id);
                const first = c.topics[0]?.lessons[0];
                return (
                  <Link key={c.id} href={`/learn/${subject.id}/${c.id}`} className="block">
                    <Card className="transition hover:-translate-y-0.5 hover:shadow-md">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 gap-3">
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isDone ? "bg-green-100 text-green-700" : theme.soft + " " + theme.text} font-bold`}>
                            {isDone ? "✓" : c.number}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold">{c.title.en}</p>
                            <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{first?.simpleExplanation ?? ""}</p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <Badge tone={isDone ? "green" : "slate"}>{lessons} lesson{lessons === 1 ? "" : "s"}</Badge>
                              <Badge tone="blue">{qs} practice questions</Badge>
                              {officialMatch ? <Badge tone="green">official upload included</Badge> : <Badge tone="amber">starter</Badge>}
                            </div>
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-brand-700">{isDone ? "Review →" : "Open →"}</span>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <Card>
            <h3 className="font-bold">This course includes</h3>
            <ul className="mt-2 space-y-2 text-sm text-slate-600">
              <li>📖 Beginner explanations from zero</li>
              <li>🧠 Key terms, definitions and examples</li>
              <li>🧮 Formulas and solved examples</li>
              <li>✅ Practice quizzes with instant feedback</li>
              <li>🔁 Revision notes and memory tips</li>
              <li>🧑‍🏫 AI teacher grounded in your uploads</li>
            </ul>
          </Card>
          <Card className="bg-slate-50">
            <h3 className="font-bold">Official material</h3>
            <p className="mt-1 text-sm text-slate-600">These chapters are clearly-labelled starter lessons. Upload the official Telangana syllabus and textbook to make them exam-accurate and citable.</p>
            <Link href="/admin" className="mt-2 inline-block text-sm font-semibold text-brand-700 underline">Admin upload →</Link>
          </Card>
          <Card>
            <h3 className="font-bold">Keep practising</h3>
            <div className="mt-2 space-y-2 text-sm">
              <Link className="block text-brand-700 underline" href={`/tests?subject=${subject.id}`}>Tests & quizzes →</Link>
              <Link className="block text-brand-700 underline" href={`/teacher?subject=${subject.id}`}>Ask the AI teacher →</Link>
              <Link className="block text-brand-700 underline" href="/revision">Memory Lab →</Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
