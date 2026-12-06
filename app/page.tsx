"use client";

import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { Card, Button } from "@/components/ui";
import { SUBJECTS } from "@/lib/content";
import { useSettings } from "@/lib/settings";
import { loc } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { loadProgress, computeSuccessMetrics } from "@/lib/progress";

export default function HomePage() {
  const { t, settings } = useSettings();
  const [streak, setStreak] = useState(0);
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const s = loadProgress();
    setStreak(s.streak.current);
    const exam = s.profile?.examDate ?? settings.examDate;
    if (exam) { const ms = new Date(exam).getTime() - Date.now(); setDays(Math.max(0, Math.ceil(ms / 86400000))); }
    void computeSuccessMetrics(s);
  }, [settings.examDate]);

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-500 px-6 py-12 text-white shadow">
        <p className="text-sm font-medium uppercase tracking-wide text-brand-100">Telangana SSC Class 10 · {t("freeForStudents")}</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{t("appName")}</h1>
        <p className="mt-3 max-w-2xl text-lg text-brand-50">{t("tagline")}</p>
        <div className="mt-6"><SearchBar /></div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/my-60-day"><Button variant="accent">🗓️ {t("myPlan")}</Button></Link>
          <Link href="/foundation-school"><Button variant="ghost" className="!bg-white/15 !text-white hover:!bg-white/25">🌱 {t("foundationSchool")}</Button></Link>
          <Link href="/teacher"><Button variant="ghost" className="!bg-white/15 !text-white hover:!bg-white/25">🧑‍🏫 {t("aiTeacher")}</Button></Link>
          <Link href="/onboarding"><Button variant="ghost" className="!bg-white/15 !text-white hover:!bg-white/25">✨ {t("startOnboarding")}</Button></Link>
        </div>
        <p className="mt-4 text-sm text-brand-100">{t("noRegistration")}</p>
      </section>

      {/* quick stats */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-slate-500">{t("examCountdown")}</p><p className="text-3xl font-bold">{days ?? "—"}</p><p className="text-xs text-slate-500">Set your exam date in settings / onboarding</p></Card>
        <Card><p className="text-sm text-slate-500">{t("todaysPlan")}</p><p className="text-3xl font-bold">2h</p><p className="text-xs text-slate-500">120 minutes, broken into short blocks</p></Card>
        <Card><p className="text-sm text-slate-500">{t("studyStreak")}</p><p className="text-3xl font-bold">{streak}</p><p className="text-xs text-slate-500">Days in a row</p></Card>
      </section>

      {/* 60-day journey */}
      <section>
        <Card className="bg-brand-50">
          <h2 className="text-xl font-bold">🎯 MY 60-DAY SSC SUCCESS JOURNEY</h2>
          <p className="mt-2 text-sm">A realistic 120-minutes-a-day programme in 4 stages. Foundation → concepts → exam practice → revision & mocks. Personalised from your level & weak areas. <Link href="/my-60-day" className="font-semibold text-brand-700 underline">Open my plan →</Link></p>
        </Card>
      </section>

      {/* subjects */}
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-bold">{t("allSubjects")}</h2><Link href="/subjects" className="text-sm font-semibold text-brand-700">View all →</Link></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SUBJECTS.map((s) => (
            <Link key={s.id} href={`/subjects/${s.id}`}><Card className="h-full transition hover:shadow-md">
              <span className="text-2xl" aria-hidden>{s.icon}</span>
              <p className="mt-1 font-semibold">{loc(s.name, settings.interfaceLang)}</p>
              <p className="mt-1 text-xs text-slate-500 line-clamp-2">{loc(s.description, settings.interfaceLang)}</p>
            </Card></Link>
          ))}
        </div>
      </section>

      {/* features */}
      <section>
        <h2 className="mb-3 text-xl font-bold">Everything in one place</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => <Link key={f.href} href={f.href}><Card className="h-full transition hover:shadow-md"><span className="text-2xl" aria-hidden>{f.icon}</span><p className="mt-1 font-semibold">{f.title}</p><p className="mt-1 text-xs text-slate-500">{f.body}</p></Card></Link>)}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
        <p className="font-semibold text-slate-800">Start from zero. We never assume you already know.</p>
        <p className="mt-1">{t("starterContentNote")}</p>
        <p className="mt-1">{t("officialSourceNote")}</p>
        <p className="mt-1">{t("encourageNoShame")}</p>
      </section>
    </div>
  );
}

const FEATURES = [
  { href: "/foundation-school", icon: "🌱", title: "Foundation School", body: "Rebuild basics: numbers, reading, Telugu alphabet, English grammar — from absolute zero." },
  { href: "/my-60-day", icon: "🗓️", title: "My 60-Day Plan", body: "2-hour daily plan, 4 stages, auto catch-up, weak-area focus." },
  { href: "/teacher", icon: "🧑‍🏫", title: "AI Personal Teacher", body: "Ask anything; explain, solve, simplify, quiz; 4 languages." },
  { href: "/camera", icon: "📷", title: "Camera & Upload", body: "Photograph pages, upload PDFs/notes; explain, solve, translate, check answers." },
  { href: "/previous-papers", icon: "📄", title: "Previous Papers", body: "Analyse repeated questions & topic frequency from uploaded papers." },
  { href: "/tests", icon: "✅", title: "Tests & Quizzes", body: "Daily, topic, chapter, subject, weekly, mock, timed." },
  { href: "/answer-trainer", icon: "✍️", title: "Answer-Writing Trainer", body: "Board-style answer practice + AI estimate feedback." },
  { href: "/revision", icon: "🔁", title: "Revision Centre", body: "Spaced repetition, flashcards, mistake notebook." },
  { href: "/progress", icon: "📊", title: "My Progress", body: "Mastery, improvement, weak areas — real learning outcomes." },
  { href: "/games", icon: "🎮", title: "Learning Games", body: "Maths, language, science, social — fun revision." },
];
