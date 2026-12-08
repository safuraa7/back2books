"use client";

import { useState } from "react";
import { starterBank, pickQuestions } from "@/lib/questionbank";
import { Quiz } from "@/components/Quiz";
import { Card, Badge } from "@/components/ui";
import { SUBJECTS } from "@/lib/content";
import type { Question, SubjectCode } from "@/lib/types";

const BANK = starterBank();
const KINDS = ["daily", "topic", "chapter", "subject", "weekly", "pyq", "mock"] as const;
type Kind = (typeof KINDS)[number];

export default function TestsPage() {
  const [kind, setKind] = useState<Kind>("daily");
  const [subject, setSubject] = useState<SubjectCode | "">("");
  const [timed, setTimed] = useState(false);
  const [key, setKey] = useState(0);

  const questions: Question[] = (() => {
    const seed = key + 1;
    switch (kind) {
      case "daily": return pickQuestions(BANK, { subjectId: subject || undefined, limit: 5, seed });
      case "topic": return pickQuestions(BANK, { subjectId: subject || undefined, limit: 4, seed });
      case "chapter": return pickQuestions(BANK, { subjectId: subject || undefined, limit: 8, seed });
      case "subject": return pickQuestions(BANK, { subjectId: subject || undefined, seed });
      case "weekly": return pickQuestions(BANK, { limit: 12, seed });
      case "pyq": return BANK.filter((q) => q.source === "previous-paper" || q.year).concat(pickQuestions(BANK, { subjectId: subject || undefined, limit: 6, seed }));
      case "mock": return pickQuestions(BANK, { limit: 20, seed });
      default: return pickQuestions(BANK, { limit: 5, seed });
    }
  })();

  const seconds = timed ? (kind === "mock" ? 1800 : kind === "weekly" ? 600 : 300) : undefined;

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">✅ Examination Test Centre</h1><p className="mt-1 text-sm text-slate-600">Daily · topic · chapter · subject · weekly · previous-year · full mock · timed. Official marking scheme where available; results, weak areas, revision, mistake notebook.</p></header>
      <Card className="flex flex-wrap items-center gap-2">
        <select value={kind} onChange={(e) => { setKind(e.target.value as Kind); setKey((k) => k + 1); }} className="rounded-lg border px-2 py-2 text-sm">{KINDS.map((k) => <option key={k} value={k}>{k}</option>)}</select>
        <select value={subject} onChange={(e) => { setSubject(e.target.value as SubjectCode | ""); setKey((k) => k + 1); }} className="rounded-lg border px-2 py-2 text-sm"><option value="">All subjects</option>{SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name.en}</option>)}</select>
        <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={timed} onChange={(e) => { setTimed(e.target.checked); setKey((k) => k + 1); }} /> Timed</label>
        <button onClick={() => setKey((k) => k + 1)} className="rounded-lg bg-slate-100 px-3 py-2 text-sm">New set</button>
      </Card>
      <Card className="text-xs text-slate-500">Objective questions auto-graded; short/long answers compared for keywords & flagged for self-review. Official content vs starter vs previous-year shown. <Badge tone="amber">starter content</Badge> Until official papers are uploaded, questions are starter/AI practice — not invented official papers.</Card>
      <Quiz key={key} questions={questions} kind={kind === "mock" ? "mock" : kind === "pyq" ? "pyq" : kind} title={kind} subjectId={subject || undefined} timedSeconds={seconds} />
    </div>
  );
}
