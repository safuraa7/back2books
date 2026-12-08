"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { Card, Badge, ProgressBar, Button } from "@/components/ui";
import { SUBJECTS } from "@/lib/content";
import { allChapters, chaptersFor, COURSE_THEME, totalChapterCount } from "@/lib/courses";
import { generatePlan, stageForDay, STAGE_INFO } from "@/lib/planner";
import { loadProgress, type ProgressState } from "@/lib/progress";
import { dueCards } from "@/lib/srs";
import { useSettings } from "@/lib/settings";
import { loc } from "@/lib/i18n";
import type { StudyPlan, SubjectCode } from "@/lib/types";

export default function HomePage() {
  const { t, settings } = useSettings();
  const [state, setState] = useState<ProgressState | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    const s = loadProgress();
    const moment = Date.now();
    setNow(moment);
    setTodayLabel(new Date(moment).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }));
    setState(s);
    const chapters = allChapters();
    const p = s.plan ?? generatePlan({
      profile: {
        daysRemaining: s.profile?.daysRemaining ?? 60,
        dailyMinutes: s.profile?.dailyMinutes ?? settings.dailyMinutes ?? 120,
        subjects: s.profile?.subjects ?? [], difficultSubjects: s.profile?.difficultSubjects ?? [],
        levels: s.profile?.levels ?? {}, studiedChapters: [],
      },
      chapters, totalDays: 60,
    });
    setPlan(p);
    fetch("/api/auth?action=me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (d?.user?.name) setAccount(d.user.name); })
      .catch(() => { /* guest */ });
  }, [settings.dailyMinutes]);

  const chapters = useMemo(() => allChapters(), []);
  const completedIds = useMemo(() => state?.completedChapters ?? [], [state?.completedChapters]);
  const doneCount = chapters.filter((c) => completedIds.includes(c.id)).length;
  const nextChapter = useMemo(() => {
    const preferred = state?.profile?.subjects ?? [];
    const ordered = [...chapters].sort((a, b) => Number(preferred.includes(b.subjectId)) - Number(preferred.includes(a.subjectId)));
    return ordered.find((c) => !completedIds.includes(c.id)) ?? chapters[0];
  }, [chapters, completedIds, state]);

  const examDate = state?.profile?.examDate ?? settings.examDate;
  const days = examDate && now !== null ? Math.max(0, Math.ceil((new Date(examDate).getTime() - now) / 86400000)) : null;
  const today = plan?.days.find((d) => d.status === "today") ?? plan?.days[0];
  const todayDone = today?.blocks.filter((b) => b.done).length ?? 0;
  const todayTotal = today?.blocks.filter((b) => b.kind !== "break").length ?? 0;
  const targetPct = todayTotal ? (todayDone / todayTotal) * 100 : 0;
  const stage = stageForDay(today?.day ?? 1);

  const results = state?.results ?? [];
  const avg = results.length ? Math.round(results.reduce((a, r) => a + (r.totalMarks ? (r.obtainedMarks / r.totalMarks) * 100 : 0), 0) / results.length) : null;
  const due = state ? dueCards(state.cards).length : 0;
  const streak = state?.streak.current ?? 0;
  const name = state?.profile?.name ?? account;

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">{todayLabel || "Today"}</p>
          <h1 className="mt-1 text-3xl font-bold">{t("welcome")}{name ? `, ${name}` : ""} 👋</h1>
          <p className="mt-1 text-sm text-slate-600">Small daily steps. One chapter at a time. You are preparing for Telangana SSC Class 10.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/teacher"><Button>🧑‍🏫 {t("aiTeacher")}</Button></Link>
          <Link href="/my-60-day"><Button variant="ghost">🗓️ {t("myPlan")}</Button></Link>
        </div>
      </section>

      <SearchBar />

      {/* Continue + daily target */}
      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden border-0 bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 p-0 text-white">
          <div className="p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-100">Continue learning</p>
            {nextChapter ? (
              <>
                <h2 className="mt-2 text-2xl font-bold">{nextChapter.title.en}</h2>
                <p className="mt-1 text-sm text-brand-50">
                  {SUBJECTS.find((s) => s.id === nextChapter.subjectId)?.name.en} · Chapter {nextChapter.number} · {nextChapter.topics[0]?.lessons.length ?? 1} lesson
                </p>
                <p className="mt-3 line-clamp-2 max-w-xl text-sm text-white/80">{nextChapter.topics[0]?.lessons[0]?.simpleExplanation}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link href={`/learn/${nextChapter.subjectId}/${nextChapter.id}`} className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-700 hover:bg-brand-50">Resume lesson →</Link>
                  <Link href={`/subjects/${nextChapter.subjectId}`} className="text-sm font-semibold text-white/90 underline">View course</Link>
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm">All starter chapters completed. Revise with the Memory Lab or upload official material in Admin.</p>
            )}
            <div className="mt-5">
              <div className="mb-1 flex justify-between text-xs text-brand-100"><span>Course progress</span><span>{doneCount}/{chapters.length} chapters</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-white" style={{ width: `${chapters.length ? (doneCount / chapters.length) * 100 : 0}%` }} /></div>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold">Today&apos;s target</p>
              <p className="mt-0.5 text-xs text-slate-500">{today?.totalMinutes ?? 120} minutes · {STAGE_INFO[stage].name}</p>
            </div>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{Math.round(targetPct)}%</span>
          </div>
          <div className="mt-3"><ProgressBar value={targetPct} label={`${todayDone} of ${todayTotal} study blocks`} /></div>
          <ul className="mt-3 space-y-1.5 text-sm">
            {(today?.blocks ?? []).slice(0, 4).map((b) => (
              <li key={b.id} className="flex items-center gap-2">
                <span className={b.done ? "text-green-600" : "text-slate-300"} aria-hidden>{b.done ? "✓" : "○"}</span>
                <span className={`flex-1 truncate ${b.done ? "text-slate-400 line-through" : "text-slate-700"}`}>{b.title}</span>
                <span className="text-xs text-slate-400">{b.minutes}m</span>
              </li>
            ))}
          </ul>
          <Link href="/my-60-day" className="mt-3 inline-block text-sm font-semibold text-brand-700 underline">Open today&apos;s schedule →</Link>
        </Card>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon="⏳" label={t("examCountdown")} value={days === null ? "—" : String(days)} hint={examDate ? new Date(examDate).toLocaleDateString("en-IN") : "Set your exam date"} href="/settings" />
        <StatCard icon="🔥" label={t("studyStreak")} value={`${streak}`} hint={`Best: ${state?.streak.longest ?? 0} days`} href="/progress" />
        <StatCard icon="📚" label="Chapters done" value={`${doneCount}`} hint={`of ${totalChapterCount()} starter chapters`} href="/progress" />
        <StatCard icon="🎯" label="Quiz average" value={avg === null ? "—" : `${avg}%`} hint={results.length ? `${results.length} attempts` : "Take your first quiz"} href="/tests" />
      </section>

      {/* Courses */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div><h2 className="text-xl font-bold">{t("allSubjects")}</h2><p className="text-sm text-slate-500">Your eight SSC courses</p></div>
          <Link href="/learn" className="text-sm font-semibold text-brand-700">Browse catalogue →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {SUBJECTS.map((s) => {
            const cs = chaptersFor(s.id);
            const done = cs.filter((c) => completedIds.includes(c.id)).length;
            const pct = cs.length ? (done / cs.length) * 100 : 0;
            const theme = COURSE_THEME[s.id as SubjectCode];
            return (
              <Link key={s.id} href={`/subjects/${s.id}`}>
                <Card className="h-full p-0 transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className={`rounded-t-2xl bg-gradient-to-br ${theme.gradient} px-4 py-3 text-white`}>
                    <div className="flex items-center justify-between"><span className="text-2xl" aria-hidden>{s.icon}</span><span className="text-xs font-semibold">{done}/{cs.length}</span></div>
                    <p className="mt-1 font-bold">{loc(s.name, settings.interfaceLang)}</p>
                  </div>
                  <div className="p-3"><ProgressBar value={pct} /><p className="mt-2 text-xs text-slate-500">{pct === 0 ? "Not started" : pct >= 100 ? "Completed" : "In progress"}</p></div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Plan + quiz + revision */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="bg-brand-50">
          <div className="flex items-center justify-between"><h2 className="font-bold">🗓️ My 60-day journey</h2><Badge tone="blue">Day {today?.day ?? 1}/60</Badge></div>
          <p className="mt-1 text-sm text-slate-600">{STAGE_INFO[stage].name}: {STAGE_INFO[stage].goals[0]}</p>
          <div className="mt-3"><ProgressBar value={((today?.day ?? 1) / 60) * 100} /></div>
          <Link href="/my-60-day" className="mt-3 inline-block text-sm font-semibold text-brand-700 underline">Continue my plan →</Link>
        </Card>

        <Card>
          <div className="flex items-center justify-between"><h2 className="font-bold">🧠 Memory Lab</h2><Badge tone={due ? "amber" : "green"}>{due ? `${due} due` : "all clear"}</Badge></div>
          <p className="mt-1 text-sm text-slate-600">Flashcards with spaced repetition, mnemonics and weak-topic drills.</p>
          <div className="mt-3 flex gap-2 text-xs">
            <span className="rounded-lg bg-slate-100 px-2 py-1">{state?.cards.length ?? 0} cards</span>
            <span className="rounded-lg bg-slate-100 px-2 py-1">{state?.mistakes.length ?? 0} mistakes</span>
          </div>
          <Link href="/revision" className="mt-3 inline-block text-sm font-semibold text-brand-700 underline">Open Memory Lab →</Link>
        </Card>

        <Card>
          <div className="flex items-center justify-between"><h2 className="font-bold">🏆 Achievements</h2><Badge tone="purple">{streak >= 30 ? "Gold" : streak >= 7 ? "Silver" : "Starter"}</Badge></div>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
            <li>{streak >= 1 ? "✅" : "○"} First study day</li>
            <li>{streak >= 7 ? "✅" : "○"} 7-day streak</li>
            <li>{doneCount >= 1 ? "✅" : "○"} Complete a chapter</li>
            <li>{results.length >= 1 ? "✅" : "○"} Take a quiz</li>
            <li>{due === 0 && (state?.cards.length ?? 0) > 0 ? "✅" : "○"} Clear revision queue</li>
          </ul>
          <Link href="/progress" className="mt-3 inline-block text-sm font-semibold text-brand-700 underline">See all progress →</Link>
        </Card>
      </section>

      {/* Quick tools */}
      <section>
        <h2 className="mb-3 text-xl font-bold">Everything in one place</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((f) => (
            <Link key={f.href} href={f.href}><Card className="h-full transition hover:-translate-y-0.5 hover:shadow-md"><span className="text-2xl" aria-hidden>{f.icon}</span><p className="mt-1 font-semibold">{f.title}</p><p className="mt-1 text-xs text-slate-500">{f.body}</p></Card></Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <p className="font-semibold">Start from zero. We never assume you already know.</p>
        <p className="mt-1">{t("starterContentNote")}</p>
        <p className="mt-1">{t("officialSourceNote")}</p>
        <p className="mt-1">{t("encourageNoShame")}</p>
      </section>
    </div>
  );
}

function StatCard({ icon, label, value, hint, href }: { icon: string; label: string; value: string; hint: string; href: string }) {
  return (
    <Link href={href}>
      <Card className="h-full transition hover:shadow-md">
        <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><span aria-hidden>{icon}</span></div>
        <p className="mt-1 text-3xl font-bold">{value}</p>
        <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
      </Card>
    </Link>
  );
}

const TOOLS = [
  { href: "/foundation-school", icon: "🌱", title: "Foundation School", body: "Numbers, reading, Telugu alphabet and grammar from absolute zero." },
  { href: "/tests", icon: "✅", title: "Tests & quizzes", body: "Instant feedback, explanations and mistake tracking." },
  { href: "/previous-papers", icon: "📄", title: "Previous papers", body: "Find repeated questions in your uploaded papers." },
  { href: "/answer-trainer", icon: "✍️", title: "Answer trainer", body: "Practise board-style answers and get structured feedback." },
  { href: "/games", icon: "🎮", title: "Learning games", body: "Quick, fun revision for maths, languages and science." },
  { href: "/camera", icon: "📷", title: "Camera & upload", body: "Photograph a page or upload a PDF and ask the AI teacher." },
  { href: "/revision", icon: "🧠", title: "Memory Lab", body: "Spaced repetition, mnemonics and confidence checks." },
  { href: "/progress", icon: "📊", title: "My progress", body: "Real learning outcomes, not just time spent." },
];
