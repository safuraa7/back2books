"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { generatePlan, applyCatchUp, toggleBlockDone, STAGE_INFO, DEFAULT_DAILY_MINUTES, stageForDay } from "@/lib/planner";
import { SUBJECTS } from "@/lib/content";
import { allChapters } from "@/lib/courses";
import { loadProgress, updateProgress, markStudyDay } from "@/lib/progress";
import { Card, Button, Badge, ProgressBar } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import type { StudyPlan, SubjectCode, Chapter, StudyBlock } from "@/lib/types";

const CHAPTERS: Chapter[] = allChapters();

export default function My60Day() {
  const { settings, t } = useSettings();
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [today, setToday] = useState(1);
  const [missed, setMissed] = useState("");

  function buildPlan(dailyMinutes: number, daysRemaining: number, difficultSubjects: SubjectCode[], subjects: SubjectCode[], levels: Partial<Record<SubjectCode, number>>): StudyPlan {
    return generatePlan({
      profile: { daysRemaining, dailyMinutes, subjects, difficultSubjects, levels, studiedChapters: [] },
      chapters: CHAPTERS, totalDays: 60,
    });
  }

  useEffect(() => {
    const s = loadProgress();
    const p = s.plan ?? buildPlan(settings.dailyMinutes, s.profile?.daysRemaining ?? 60, s.profile?.difficultSubjects ?? [], s.profile?.subjects ?? [], s.profile?.levels ?? {});
    setPlan(p); setToday(Math.min(60, s.profile?.daysRemaining ? 61 - s.profile.daysRemaining : 1));
  }, [settings.dailyMinutes]);

  function regenerate(minutes: number, structure?: StudyPlan["structure"]) {
    const s = loadProgress();
    // Keep the value safe even while the number input is being edited.
    const safeMinutes = Number.isFinite(minutes) ? Math.min(600, Math.max(30, Math.round(minutes))) : (plan?.dailyMinutes ?? DEFAULT_DAILY_MINUTES);
    const regen = generatePlan({
      profile: { daysRemaining: s.profile?.daysRemaining ?? 60, dailyMinutes: safeMinutes, subjects: s.profile?.subjects ?? [], difficultSubjects: s.profile?.difficultSubjects ?? [], levels: s.profile?.levels ?? {}, studiedChapters: [] },
      chapters: CHAPTERS, totalDays: 60, structure,
    });
    setPlan(regen); updateProgress((st) => ({ ...st, plan: regen }));
  }

  function adjustStructure(kind: StudyBlock["kind"], delta: number) {
    if (!plan) return;
    const minutes = plan.dailyMinutes;
    const next = plan.structure.map((b) => b.kind === kind ? { ...b, minutes: Math.max(1, b.minutes + delta) } : b);
    // keep total at dailyMinutes by trimming review
    let total = next.reduce((a, b) => a + b.minutes, 0);
    const rev = next.find((b) => b.kind === "review") ?? next.find((b) => b.kind === "quiz");
    if (rev) { rev.minutes = Math.max(1, rev.minutes - (total - minutes)); total = next.reduce((a, b) => a + b.minutes, 0); }
    regenerate(minutes, next);
  }

  function toggle(day: number, blockId: string, done: boolean) {
    setPlan((prev) => { if (!prev) return prev; const next = toggleBlockDone(prev, day, blockId, done); updateProgress((st) => ({ ...st, plan: next })); if (done) markStudyDay(); return next; });
  }

  function doCatchUp() {
    if (!plan) return;
    const days = missed.split(",").map((x) => parseInt(x.trim(), 10)).filter((n) => n >= 1 && n <= 60);
    const next = applyCatchUp(plan, days);
    setPlan(next); updateProgress((st) => ({ ...st, plan: next }));
  }

  const current = plan?.days.find((d) => d.day === today);
  const completedDays = plan?.days.filter((d) => d.status === "completed").length ?? 0;
  const stage = stageForDay(today);

  const weekly = useMemo(() => {
    if (!plan) return null;
    const week = plan.days.filter((d) => Math.ceil(d.day / 7) === Math.ceil(today / 7));
    const done = week.filter((d) => d.status === "completed").length;
    return { done, total: week.length };
  }, [plan, today]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">MY 60-DAY SSC SUCCESS JOURNEY</h1>
        <p className="mt-1 text-sm text-slate-600">Realistic daily timetable · ~{plan?.dailyMinutes ?? DEFAULT_DAILY_MINUTES} minutes/day · 4 stages · nothing requires 5–8 hours.</p>
      </header>

      <Card className="bg-amber-50 border-amber-200">
        <ul className="list-disc space-y-1 pl-5 text-xs text-amber-900">{plan?.disclaimers.map((d, i) => <li key={i}>{d}</li>)}</ul>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm text-slate-500">Day {today} of 60</p><p className="font-semibold">{STAGE_INFO[stage].name}</p></div>
          <div className="flex gap-4"><Stat label="Days completed" value={String(completedDays)} />{weekly && <Stat label="This week" value={`${weekly.done}/${weekly.total}`} />}</div>
        </div>
        <div className="mt-3"><ProgressBar value={(completedDays / 60) * 100} label="Overall progress" /></div>
      </Card>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {([1, 2, 3, 4] as const).map((s) => (
          <Card key={s} className={stage === s ? "border-brand-500 ring-1 ring-brand-500" : ""}>
            <Badge tone="blue">{STAGE_INFO[s].days}</Badge>
            <p className="mt-1 text-sm font-semibold">{STAGE_INFO[s].name}</p>
            <ul className="mt-1 list-disc pl-4 text-xs text-slate-500">{STAGE_INFO[s].goals.slice(0, 3).map((g, i) => <li key={i}>{g}</li>)}</ul>
          </Card>
        ))}
      </section>

      <Card>
        <h2 className="font-semibold">Daily structure (total {plan?.dailyMinutes ?? 120} min)</h2>
        <p className="mt-1 text-xs text-slate-500">Adjust any block; total is kept at your daily limit. (Recommended defaults shown.)</p>
        <div className="mt-2 space-y-1.5">
          {plan?.structure.map((s, i) => (
            <div key={i} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-2 py-1 text-sm">
              <span>{s.title}</span>
              <span className="flex items-center gap-1"><button className="rounded border px-2 py-0.5" onClick={() => adjustStructure(s.kind, -5)} aria-label={`Reduce ${s.title}`}>−</button><span className="w-10 text-center">{s.minutes}m</span><button className="rounded border px-2 py-0.5" onClick={() => adjustStructure(s.kind, 5)} aria-label={`Increase ${s.title}`}>+</button></span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-sm">Daily minutes</label>
          <input type="number" min={30} max={600} value={plan?.dailyMinutes ?? 120} onChange={(e) => regenerate(Number(e.target.value))} className="w-24 rounded-lg border px-2 py-1 text-sm" />
          <span className="text-xs text-slate-500">Max planned {plan?.dailyMinutes ?? 120} unless you voluntarily change it.</span>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Day selector</h2>
          <div className="flex items-center gap-2"><Button variant="ghost" onClick={() => setToday((d) => Math.max(1, d - 1))}>←</Button><span className="text-sm">Day {today}</span><Button variant="ghost" onClick={() => setToday((d) => Math.min(60, d + 1))}>→</Button></div>
        </div>
        {current && (
          <div className="mt-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{current.theme}</p><Badge>{current.totalMinutes} min</Badge></div>
            <ul className="mt-3 space-y-2">{current.blocks.map((b) => <BlockRow key={b.id} block={b} onToggle={(done) => toggle(current.day, b.id, done)} />)}</ul>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="font-semibold">Catch-up &amp; rest mechanism</h2>
        <p className="mt-1 text-sm text-slate-600">Missed a day? No overload. Enter missed day numbers (comma-separated); we gently redistribute into upcoming days within your daily limit, and convert a later rest day.</p>
        <div className="mt-2 flex gap-2"><input value={missed} onChange={(e) => setMissed(e.target.value)} placeholder="e.g. 3, 7, 12" className="w-48 rounded-lg border px-2 py-1 text-sm" /><Button onClick={doCatchUp}>Apply catch-up</Button></div>
        <p className="mt-2 text-xs text-slate-500">Stage 4 includes a rest / light-revision day. {t("noGuarantee")}</p>
      </Card>

      <Card>
        <h2 className="font-semibold">Personalised for you</h2>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600">{plan?.personalizationNotes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        <div className="mt-3 flex flex-wrap gap-2"><Link href="/onboarding"><Button variant="ghost">Update my assessment</Button></Link><Link href="/previous-papers"><Button variant="ghost">Add previous papers to sharpen priorities</Button></Link></div>
      </Card>

      <Card className="text-xs text-slate-500">Subjects considered: {SUBJECTS.map((s) => s.name.en).join(", ")}. This plan sequences the built-in starter chapters across all eight subjects. Uploaded official textbooks are used by the AI teacher and search; importing an official syllabus directly into the day-by-day planner is not yet enabled.</Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) { return <div className="text-center"><p className="text-lg font-bold">{value}</p><p className="text-xs text-slate-500">{label}</p></div>; }

function BlockRow({ block, onToggle }: { block: StudyBlock; onToggle: (done: boolean) => void }) {
  const iconMap: Record<string, string> = { recall: "↺", learn: "▣", examples: "✎", break: "☕", "subject-practice": "◎", quiz: "✓", review: "✎", revision: "↺", mock: "▤", "catch-up": "⏪", rest: "☾" };
  const icon = iconMap[block.kind] ?? "•";
  return (
    <li className={`flex items-start gap-2 rounded-xl border p-2 text-sm ${block.done ? "border-green-200 bg-green-50" : "border-slate-200"}`}>
      <input type="checkbox" checked={!!block.done} onChange={(e) => onToggle(e.target.checked)} className="mt-1" aria-label={`Mark ${block.title} done`} disabled={block.kind === "break"} />
      <span aria-hidden>{icon}</span>
      <span className="flex-1"><span className="font-medium">{block.title}</span>{block.subjectId ? <span className="text-xs text-slate-500"> · {block.subjectId}</span> : null}{block.objectives?.length ? <span className="block text-xs text-slate-500">{block.objectives.join("; ")}</span> : null}</span>
      <span className="text-xs text-slate-500">{block.minutes}m</span>
    </li>
  );
}
