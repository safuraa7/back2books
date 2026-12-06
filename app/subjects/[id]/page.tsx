"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { getSubject, seedFoundationMaths } from "@/lib/content";
import { Card, Badge } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import { loc } from "@/lib/i18n";

export default function SubjectPage() {
  const params = useParams<{ id: string }>();
  const { settings } = useSettings();
  const subject = getSubject(params.id as any);
  const foundation = params.id === "maths" ? seedFoundationMaths() : [];

  if (!subject) return <Card><p>Subject not found.</p><Link href="/subjects" className="text-brand-700 underline">All subjects</Link></Card>;

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3"><span className="text-4xl" aria-hidden>{subject.icon}</span><div><h1 className="text-2xl font-bold">{loc(subject.name, settings.interfaceLang)}</h1><p className="text-sm text-slate-500">{loc(subject.description, settings.interfaceLang)}</p></div></header>
      <Card className="bg-amber-50 border-amber-200 text-sm text-amber-900">Official chapters are loaded from your uploaded Telangana SSC syllabus + textbooks for your academic year. <Link href="/admin" className="underline">Upload official materials →</Link></Card>

      {subject.id === "telugu" && <TeluguZeroCard />}
      {subject.streams && <Card><p className="font-semibold">Sections</p><div className="mt-1 flex flex-wrap gap-1">{subject.streams.map((s) => <Badge key={s}>{s}</Badge>)}</div></Card>}

      <section>
        <h2 className="mb-2 font-bold">Chapters</h2>
        {foundation.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {foundation.map((c) => <Link key={c.id} href={`/learn/maths/${c.id}`}><Card className="hover:shadow-md"><p className="font-medium">{c.number}. {c.title.en}</p><p className="text-xs text-slate-500">{c.topics[0]?.lessons[0]?.simpleExplanation.slice(0, 90)}…</p></Card></Link>)}
          </div>
        ) : (
          <Card><p className="text-sm text-slate-600">No official chapters loaded yet. Upload the official syllabus + textbook, or start with <Link href="/foundation-school" className="text-brand-700 underline">Foundation School</Link>.</p></Card>
        )}
      </section>

      <Card><p className="text-sm text-slate-600">Practice: <Link href={`/tests?subject=${subject.id}`} className="text-brand-700 underline">Tests & quizzes</Link> · <Link href="/answer-trainer" className="text-brand-700 underline">Answer-writing trainer</Link> · <Link href={`/teacher?subject=${subject.id}`} className="text-brand-700 underline">Ask AI Personal Teacher</Link></p></Card>
    </div>
  );
}

function TeluguZeroCard() {
  return (
    <Card className="border-brand-200 bg-brand-50">
      <p className="font-semibold">తెలుగు Zero-to-SSC</p>
      <p className="mt-1 text-sm">You may know English, Hindi or Urdu but zero Telugu. We teach Telugu through your selected explanation language. <Link href="/foundation-school" className="underline">Open Telugu Foundation →</Link></p>
    </Card>
  );
}
