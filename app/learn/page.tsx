"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SUBJECTS } from "@/lib/content";
import { chaptersFor, COURSE_THEME } from "@/lib/courses";
import { Card, Badge, ProgressBar, Button } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import { loc } from "@/lib/i18n";
import { SearchBar } from "@/components/SearchBar";
import { loadProgress } from "@/lib/progress";
import type { SubjectCode } from "@/lib/types";

export default function LearnPage() {
  const { settings, t } = useSettings();
  const [completed, setCompleted] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setCompleted(loadProgress().completedChapters);
    const refresh = () => setCompleted(loadProgress().completedChapters);
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const rows = useMemo(() => SUBJECTS.map((s) => {
    const chapters = chaptersFor(s.id);
    const done = chapters.filter((c) => completed.includes(c.id)).length;
    return { subject: s, chapters, done, pct: chapters.length ? (done / chapters.length) * 100 : 0 };
  }).filter(({ subject }) => {
    const q = query.trim().toLowerCase();
    return !q || subject.name.en.toLowerCase().includes(q) || (subject.description.en ?? "").toLowerCase().includes(q);
  }), [completed, query]);

  const continueRow = rows.find((r) => r.pct > 0 && r.pct < 100) ?? rows.find((r) => r.pct === 0);
  const nextChapter = continueRow ? continueRow.chapters.find((c) => !completed.includes(c.id)) : undefined;
  const totalChapters = rows.reduce((a, r) => a + r.chapters.length, 0);
  const totalDone = rows.reduce((a, r) => a + r.done, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">Course catalogue</p>
          <h1 className="mt-1 text-3xl font-bold">{t("learn")}</h1>
          <p className="mt-1 text-sm text-slate-600">Eight complete courses. Start from zero, follow the lessons, practise, and revise with the AI teacher.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/my-60-day"><Button variant="ghost">🗓️ My 60-day plan</Button></Link>
          <Link href="/teacher"><Button>🧑‍🏫 Ask AI teacher</Button></Link>
        </div>
      </header>

      <SearchBar />

      {nextChapter && continueRow && (
        <Card className="overflow-hidden border-0 bg-slate-900 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Continue learning</p>
              <h2 className="mt-1 text-xl font-bold">{continueRow.subject.icon} {nextChapter.title.en}</h2>
              <p className="mt-1 text-sm text-slate-300">{continueRow.subject.name.en} · {continueRow.chapters.indexOf(nextChapter) + 1} of {continueRow.chapters.length} chapters · {Math.round(continueRow.pct)}% complete</p>
            </div>
            <Link href={`/learn/${continueRow.subject.id}/${nextChapter.id}`} className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 hover:bg-slate-100">Resume lesson →</Link>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-brand-400" style={{ width: `${continueRow.pct}%` }} />
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">{totalDone}</span> of {totalChapters} chapters completed across all courses</p>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter courses…"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          aria-label="Filter courses"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ subject, chapters, done, pct }) => {
          const theme = COURSE_THEME[subject.id as SubjectCode];
          const next = chapters.find((c) => !completed.includes(c.id)) ?? chapters[0];
          return (
            <Card key={subject.id} className="flex h-full flex-col overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className={`bg-gradient-to-br ${theme.gradient} p-5 text-white`}>
                <div className="flex items-start justify-between">
                  <span className="text-3xl" aria-hidden>{subject.icon}</span>
                  <Badge tone="slate">{chapters.length} chapters</Badge>
                </div>
                <h2 className="mt-3 text-xl font-bold">{loc(subject.name, settings.interfaceLang)}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-white/85">{loc(subject.description, settings.interfaceLang)}</p>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <ProgressBar value={pct} label={done ? `${done} of ${chapters.length} complete` : "Not started"} />
                <p className="mt-3 flex-1 text-sm text-slate-600">
                  {next ? <>Next: <span className="font-medium text-slate-900">{next.title.en}</span></> : "All chapters complete — revise with the Memory Lab."}
                </p>
                <div className="mt-3 flex gap-2">
                  <Link href={`/subjects/${subject.id}`} className="flex-1"><Button className="w-full" variant={pct > 0 ? "primary" : "ghost"}>{pct > 0 ? "Continue" : "View course"}</Button></Link>
                  {next && <Link href={`/learn/${subject.id}/${next.id}`}><Button variant="ghost" ariaLabel={`Open ${next.title.en}`}>▶</Button></Link>}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="bg-amber-50 text-sm text-amber-900">
        <p className="font-semibold">About starter content</p>
        <p className="mt-1">{t("starterContentNote")} Official syllabus, textbooks and previous papers uploaded by an administrator are the primary source for the AI teacher and are always cited.</p>
      </Card>
    </div>
  );
}
