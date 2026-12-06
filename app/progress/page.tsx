"use client";

import { useEffect, useState } from "react";
import { Card, ProgressBar, Badge } from "@/components/ui";
import { loadProgress, computeSuccessMetrics, type ProgressState, type SuccessMetrics } from "@/lib/progress";
import { seedFoundationMaths } from "@/lib/content";

export default function ProgressPage() {
  const [state, setState] = useState<ProgressState | null>(null);
  const [m, setM] = useState<SuccessMetrics | null>(null);
  useEffect(() => { const s = loadProgress(); setState(s); setM(computeSuccessMetrics(s, seedFoundationMaths().length)); }, []);
  if (!state || !m) return null;

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">📊 My Progress</h1><p className="mt-1 text-sm text-slate-600">Real learning outcomes, not just time spent. No shame for low marks.</p></header>

      {/* dashboard essentials */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="text-center"><p className="text-2xl font-bold">{state.streak.current}</p><p className="text-xs text-slate-500">Study streak</p></Card>
        <Card className="text-center"><p className="text-2xl font-bold">{Math.round(overallPrep(m))}</p><p className="text-xs text-slate-500">Overall preparation %</p></Card>
        <Card className="text-center"><p className="text-2xl font-bold">{state.mistakes.length}</p><p className="text-xs text-slate-500">Mistakes saved</p></Card>
        <Card className="text-center"><p className="text-2xl font-bold">{state.completedChapters.length}</p><p className="text-xs text-slate-500">Chapters complete</p></Card>
      </div>

      {/* success measurement Section 24 */}
      <Card>
        <h2 className="font-semibold">Success measurement</h2>
        <div className="mt-3 space-y-3">
          <Row label="Initial diagnostic" value={m.initialDiagnostic !== undefined ? m.initialDiagnostic.toFixed(0) + "%" : "—"} />
          <Row label="Improvement in foundational knowledge" value={m.foundationImprovement !== null ? (m.foundationImprovement >= 0 ? "+" : "") + m.foundationImprovement.toFixed(0) + " pts" : "—"} />
          <Row label="Topic mastery (avg)" value={m.topicMasteryAvg !== null ? m.topicMasteryAvg.toFixed(0) + "%" : "—"} />
          <Row label="Quiz improvement" value={m.quizImprovement !== null ? (m.quizImprovement >= 0 ? "+" : "") + m.quizImprovement.toFixed(0) + " pts" : "—"} />
          <Row label="Retention after revision" value={m.retentionAfterRevision !== null ? m.retentionAfterRevision.toFixed(0) + "%" : "—"} />
          <Row label="Chapter completion" value={m.chapterCompletion.toFixed(0) + "%"} />
          <Row label="Previous-paper performance" value={m.previousPaperPerformance !== null ? m.previousPaperPerformance.toFixed(0) + "%" : "—"} />
          <Row label="Mock examination performance" value={m.mockPerformance !== null ? m.mockPerformance.toFixed(0) + "%" : "—"} />
          <Row label="Reduction in repeated mistakes" value={m.repeatedMistakesReduced === null ? "—" : m.repeatedMistakesReduced ? "Yes" : "Not yet"} />
        </div>
      </Card>

      <Card><h2 className="font-semibold">Subject-wise progress</h2><div className="mt-2 space-y-2"><ProgressBar value={m.chapterCompletion} label="Chapters" /><p className="text-xs text-slate-500">Subject & chapter detail appears as you complete lessons & tests. Weak topics from quizzes feed your 60-day plan & revision.</p></div></Card>
      <Card className="text-xs text-slate-500">Success is genuine learning & exam readiness — not time on site or lessons opened.</Card>
    </div>
  );
}

function overallPrep(m: SuccessMetrics): number {
  const parts = [m.topicMasteryAvg, m.chapterCompletion, m.previousPaperPerformance, m.mockPerformance, m.retentionAfterRevision, m.latestDiagnostic].filter((x): x is number => x !== null && x !== undefined);
  return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : m.chapterCompletion;
}

function Row({ label, value }: { label: string; value: string }) { return <div className="flex justify-between text-sm"><span className="text-slate-600">{label}</span><span className="font-semibold">{value}</span></div>; }
