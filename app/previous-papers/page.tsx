"use client";

import { useState } from "react";
import { Card, Button, Badge, ProgressBar, EmptyState, LoadingState } from "@/components/ui";
import type { PYQAnalysis } from "@/lib/types";

export default function PreviousPapers() {
  const [analysis, setAnalysis] = useState<PYQAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [count, setCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true); setError(null);
    try { const res = await fetch("/api/analyze-papers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) }); const d = await res.json(); setAnalysis(d.analysis); setCount(d.papersAnalyzed); }
    catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">📄 Previous-Year Question Paper Analyser</h1><p className="mt-1 text-sm text-slate-600">Upload papers, model papers, answer keys & marking schemes (Admin or Camera). Auto-extract & organise by subject/chapter/topic/year/type/marks. Frequency dashboard. Never invents; no guarantees.</p></header>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">Upload previous-year papers as <span className="font-semibold">previous-paper</span> or <span className="font-semibold">model-paper</span>, tag academic year & subject. <a href="/admin" className="text-brand-700 underline">Admin upload →</a> · <a href="/camera" className="text-brand-700 underline">Camera upload →</a></p>
        <Button onClick={run} disabled={loading}>Analyse uploaded papers</Button>
      </Card>

      {loading && <LoadingState />}
      {error && <Card className="text-red-700">{error}</Card>}

      {analysis && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <Stat label="Papers analysed" value={String(count)} /><Stat label="Questions found" value={String(analysis.totalQuestions)} /><Stat label="Repeated questions" value={String(analysis.repeatedQuestions.length)} /><Stat label="Topics with evidence" value={String(analysis.frequentTopics.length)} />
          </div>

          <Card className="bg-slate-50"><p className="font-semibold">Clearly separated</p><ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
            <li><span className="font-medium">Official prescribed weightage:</span> {analysis.officialWeightage ? "from uploaded official marking scheme" : "not available — not fabricated"}</li>
            <li><span className="font-medium">Historical frequency:</span> from uploaded papers only</li>
            <li><span className="font-medium">Teacher-provided important questions:</span> {analysis.teacherImportantQuestions.length}</li>
            <li><span className="font-medium">AI-generated practice recommendations:</span> suggestions, not guarantees</li>
          </ul></Card>

          <Section title="Most frequently tested topics" items={analysis.frequentTopics.map((t) => ({ k: t.topic, v: t.count }))} empty="No previous-year papers uploaded yet — insufficient evidence." />
          <Section title="Chapters with more questions" items={analysis.frequentChapters.map((t) => ({ k: t.chapter, v: t.count }))} empty="Insufficient evidence." />
          <Section title="Question types" items={Object.entries(analysis.byType).map(([k, v]) => ({ k, v }))} empty="—" />
          <Section title="By academic year" items={Object.entries(analysis.byYear).map(([k, v]) => ({ k, v }))} empty="—" />

          {analysis.repeatedQuestions.length > 0 && (
            <Card><h2 className="font-semibold">Repeated questions (actual year + source paper)</h2>
              <div className="mt-2 space-y-2">{analysis.repeatedQuestions.map((r, i) => <div key={i} className="rounded-xl border border-slate-200 p-3 text-sm"><p className="font-medium">{r.text}</p><p className="mt-1 text-xs text-slate-500">{r.occurrences.map((o) => `${o.year ?? "?"} · ${o.sourcePaper ?? "?"}${o.marks ? ` · ${o.marks}m` : ""}`).join(" | ")}</p></div>)}</div>
            </Card>
          )}

          {analysis.importantDiagrams.length > 0 && <Section title="Important diagrams" items={analysis.importantDiagrams.map((d) => ({ k: d.name, v: d.count }))} empty="—" />}

          <Card><h2 className="font-semibold">AI practice recommendations (not guaranteed)</h2><ul className="mt-1 list-disc pl-5 text-sm">{analysis.aiRecommendations.map((r, i) => <li key={i}>{r.text} <span className="text-xs text-slate-500">— {r.reason}</span></li>)}</ul></Card>

          {analysis.insufficientEvidence.length > 0 && <Card className="border-amber-200 bg-amber-50"><h2 className="font-semibold text-amber-900">Topics with insufficient historical evidence</h2><ul className="mt-1 list-disc pl-5 text-sm text-amber-900">{analysis.insufficientEvidence.map((x, i) => <li key={i}>{x}</li>)}</ul><p className="mt-1 text-xs text-amber-800">Still covered if in the official syllabus. Not a claim they won't appear.</p></Card>}

          <Card className="text-xs text-slate-500"><ul className="list-disc pl-5">{analysis.disclaimers.map((d, i) => <li key={i}>{d}</li>)}</ul></Card>
        </div>
      )}

      {!analysis && !loading && <EmptyState title="No analysis yet" body="Upload previous-year papers, then analyse. Without papers, historical frequency cannot be computed and we say so." />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) { return <Card className="text-center"><p className="text-2xl font-bold">{value}</p><p className="text-xs text-slate-500">{label}</p></Card>; }
function Section({ title, items, empty }: { title: string; items: { k: string; v: number }[]; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.v));
  return <Card><h2 className="font-semibold">{title}</h2>{items.length === 0 ? <p className="mt-1 text-sm text-slate-500">{empty}</p> : <div className="mt-2 space-y-2">{items.map((i) => <div key={i.k}><div className="flex justify-between text-sm"><span>{i.k}</span><span className="text-slate-500">{i.v}</span></div><ProgressBar value={i.v / max * 100} /></div>)}</div>}</Card>;
}
