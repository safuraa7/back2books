"use client";

import Link from "next/link";
import { SUBJECTS } from "@/lib/content";
import { Card } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import { loc } from "@/lib/i18n";

export default function SubjectsPage() {
  const { settings } = useSettings();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">All Subjects</h1>
      <p className="text-sm text-slate-600">A separate complete course per prescribed Class 10 subject. Chapters are populated from your uploaded official Telangana SSC syllabus for your academic year.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SUBJECTS.map((s) => (
          <Link key={s.id} href={`/subjects/${s.id}`}><Card className="h-full transition hover:shadow-md">
            <span className="text-3xl" aria-hidden>{s.icon}</span>
            <p className="mt-1 text-lg font-semibold">{loc(s.name, settings.interfaceLang)}</p>
            <p className="mt-1 text-sm text-slate-500">{loc(s.description, settings.interfaceLang)}</p>
            {s.streams && <p className="mt-1 text-xs text-slate-400">{s.streams.join(" · ")}</p>}
          </Card></Link>
        ))}
      </div>
    </div>
  );
}
