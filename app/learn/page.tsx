"use client";

import Link from "next/link";
import { SUBJECTS, seedFoundationMaths } from "@/lib/content";
import { Card } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import { loc } from "@/lib/i18n";
import { SearchBar } from "@/components/SearchBar";

export default function LearnPage() {
  const { settings, t } = useSettings();
  const foundation = seedFoundationMaths();
  return (
    <div className="space-y-6">
      <header><h1 className="text-2xl font-bold">{t("learn")}</h1><p className="mt-1 text-sm text-slate-600">Academic Year → Board → Subject → Chapter → Topic → Lesson → Practice → Assessment → Revision.</p></header>
      <SearchBar />
      <Card className="bg-amber-50 border-amber-200 text-sm text-amber-900">{t("starterContentNote")}</Card>

      <section>
        <h2 className="mb-2 font-bold">All subjects</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SUBJECTS.map((s) => <Link key={s.id} href={`/subjects/${s.id}`}><Card className="h-full hover:shadow-md"><span className="text-2xl">{s.icon}</span><p className="mt-1 font-semibold">{loc(s.name, settings.interfaceLang)}</p></Card></Link>)}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-bold">Mathematics — from absolute zero (starter)</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {foundation.map((c) => <Link key={c.id} href={`/learn/maths/${c.id}`}><Card className="hover:shadow-md"><p className="text-sm font-medium">{c.number}. {c.title.en}</p><p className="text-xs text-slate-500">{c.topics[0]?.lessons[0]?.simpleExplanation.slice(0, 80)}…</p></Card></Link>)}
        </div>
      </section>
    </div>
  );
}
