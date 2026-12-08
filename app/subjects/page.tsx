"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SUBJECTS } from "@/lib/content";
import { chaptersFor, COURSE_THEME } from "@/lib/courses";
import { Card, Badge, ProgressBar } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import { loc } from "@/lib/i18n";
import { loadProgress } from "@/lib/progress";
import type { SubjectCode } from "@/lib/types";

export default function SubjectsPage() {
  const { settings } = useSettings();
  const [completed, setCompleted] = useState<string[]>([]);

  useEffect(() => {
    setCompleted(loadProgress().completedChapters);
    const refresh = () => setCompleted(loadProgress().completedChapters);
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">Telangana SSC · Class 10</p>
        <h1 className="mt-1 text-3xl font-bold">All Subjects</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">Eight complete courses. Every subject starts from the basics and builds to board-style answers. Official uploaded textbooks, syllabus and papers always override starter lessons.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SUBJECTS.map((s) => {
          const chapters = chaptersFor(s.id);
          const done = chapters.filter((c) => completed.includes(c.id)).length;
          const pct = chapters.length ? (done / chapters.length) * 100 : 0;
          const theme = COURSE_THEME[s.id as SubjectCode];
          return (
            <Link key={s.id} href={`/subjects/${s.id}`} className="group">
              <Card className="flex h-full flex-col overflow-hidden p-0 transition group-hover:-translate-y-0.5 group-hover:shadow-md">
                <div className={`bg-gradient-to-br ${theme.gradient} p-5 text-white`}>
                  <div className="flex items-start justify-between">
                    <span className="text-3xl" aria-hidden>{s.icon}</span>
                    <Badge tone="slate">{chapters.length} chapters</Badge>
                  </div>
                  <p className="mt-3 text-xl font-bold">{loc(s.name, settings.interfaceLang)}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-white/85">{loc(s.description, settings.interfaceLang)}</p>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  {s.streams && <div className="mb-3 flex flex-wrap gap-1">{s.streams.map((x) => <Badge key={x}>{x}</Badge>)}</div>}
                  <div className="mt-auto">
                    <ProgressBar value={pct} label={done ? `${done} of ${chapters.length} chapters` : "Start from chapter 1"} />
                    <p className="mt-3 text-sm font-semibold text-brand-700 group-hover:underline">Open course →</p>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
