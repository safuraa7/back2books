"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import type { Question, AssessmentResult, SubjectCode } from "@/lib/types";
import { buildResult, type AnswerInput } from "@/lib/grade";
import { addMistake, addResult, track, markStudyDay } from "@/lib/progress";
import { Button, Card, Badge, ProgressBar } from "./ui";
import { SpeakButton } from "./SpeakButton";
import { useSettings } from "@/lib/settings";
import { t as translate } from "@/lib/i18n";

export function Quiz({ questions, kind = "daily", title, subjectId, chapterId, timedSeconds, onComplete, emptyMessage }: {
  questions: Question[]; kind?: AssessmentResult["kind"]; title?: string; subjectId?: SubjectCode; chapterId?: string; timedSeconds?: number;
  onComplete?: (r: AssessmentResult) => void; emptyMessage?: string;
}) {
  const { t, settings } = useSettings();
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerInput>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [remaining, setRemaining] = useState(timedSeconds ?? 0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // The interval is created once; keep a ref so auto-submit sees the latest
  // answers instead of the empty state captured on the first render.
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const q = questions[idx];

  useEffect(() => {
    if (!timedSeconds) return;
    timer.current = setInterval(() => setRemaining((r) => { if (r <= 1) { submit(); return 0; } return r - 1; }), 1000);
    return () => { if (timer.current) clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);

  if (questions.length === 0) return <Card><p className="text-sm text-slate-500">{emptyMessage ?? t("emptyState")}</p></Card>;

  function setAnswer(questionId: string, patch: Partial<AnswerInput>) {
    setAnswers((prev) => ({ ...prev, [questionId]: { ...prev[questionId], questionId, ...patch } }));
  }

  function submit() {
    if (timer.current) clearInterval(timer.current);
    const list = Object.values(answersRef.current);
    const res = buildResult({ id: "res-" + Date.now(), kind, title: title ?? kind, questions, answers: list, subjectId, chapterId, timed: !!timedSeconds });
    setResult(res); setSubmitted(true);
    addResult(res); markStudyDay(); track(kind, { subjectId, chapterId, value: res.totalMarks ? res.obtainedMarks / res.totalMarks * 100 : 0 });
    // mistake notebook
    for (const p of res.perQuestion) {
      if (!p.correct && !p.unanswered) {
        const question = questions.find((x) => x.id === p.questionId);
        if (question) addMistake({ questionId: question.id, question: question.text, subjectId: question.subjectId, chapterId: question.chapterId, topic: p.topic, yourAnswer: p.yourAnswer ?? "", correctAnswer: p.correctAnswer, explanation: p.explanation, concept: p.topic ?? "", recommendedLesson: question.chapterId });
      }
    }
    onComplete?.(res);
  }

  if (submitted && result) return <QuizResult result={result} onRestart={() => { setSubmitted(false); setResult(null); setAnswers({}); setIdx(0); setRemaining(timedSeconds ?? 0); }} />;

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Badge tone="blue">Q {idx + 1} / {questions.length}</Badge>
        <div className="flex items-center gap-2">
          {timedSeconds ? <Badge tone={remaining < 30 ? "red" : "amber"}>⏱ {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</Badge> : null}
          <span className="text-xs text-slate-500">{answeredCount} answered</span>
        </div>
      </div>
      <ProgressBar value={(idx / questions.length) * 100} />

      <div className="mt-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-lg font-medium prose-simple">{q.text} <span className="text-sm text-slate-500">[{q.marks} mark{q.marks > 1 ? "s" : ""}]</span></p>
          <SpeakButton text={q.text} lang={settings.teachingLang} />
        </div>

        {q.type === "mcq" && q.options ? (
          <div className="mt-3 space-y-2">
            {q.options.map((opt, i) => (
              <label key={i} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${answers[q.id]?.chosenIndex === i ? "border-brand-500 bg-brand-50" : "border-slate-200"}`}>
                <input type="radio" name={q.id} checked={answers[q.id]?.chosenIndex === i} onChange={() => setAnswer(q.id, { chosenIndex: i })} />
                {opt}
              </label>
            ))}
          </div>
        ) : q.type === "true-false" ? (
          <div className="mt-3 flex gap-2">
            {["true", "false"].map((v) => (
              <label key={v} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${answers[q.id]?.yourAnswer === v ? "border-brand-500 bg-brand-50" : "border-slate-200"}`}>
                <input type="radio" name={q.id} checked={answers[q.id]?.yourAnswer === v} onChange={() => setAnswer(q.id, { yourAnswer: v })} />{v}
              </label>
            ))}
          </div>
        ) : (
          <textarea className="mt-3 w-full rounded-xl border border-slate-300 p-3 text-sm" rows={q.type === "long" || q.type === "essay" ? 6 : 3}
            placeholder="Type your answer..." value={answers[q.id]?.yourAnswer ?? ""} onChange={(e) => setAnswer(q.id, { yourAnswer: e.target.value })} aria-label="Your answer" />
        )}
      </div>

      <div className="mt-4 flex justify-between">
        <Button variant="ghost" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>← Back</Button>
        {idx < questions.length - 1 ? <Button onClick={() => setIdx((i) => i + 1)}>Next →</Button> : <Button variant="accent" onClick={submit}>Submit</Button>}
      </div>
      <p className="mt-3 text-xs text-slate-500">{t("encourageNoShame")}</p>
    </Card>
  );
}

function QuizResult({ result, onRestart }: { result: AssessmentResult; onRestart: () => void }) {
  const pct = result.totalMarks ? Math.round(result.obtainedMarks / result.totalMarks * 100) : 0;
  return (
    <Card>
      <h3 className="text-xl font-bold">Your result</h3>
      <p className="mt-1 text-sm text-slate-500">{translate("encourageNoShame", "en")}</p>
      <div className="mt-3"><ProgressBar value={pct} label={`Score ${result.obtainedMarks}/${result.totalMarks}`} /></div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="green">✓ Correct {result.correct}</Badge>
        <Badge tone="red">✗ Incorrect {result.incorrect}</Badge>
        <Badge tone="slate">○ Unanswered {result.unanswered}</Badge>
        <Badge tone="blue">{pct}%</Badge>
      </div>

      {result.weakAreas.length > 0 && <div className="mt-3"><p className="text-sm font-semibold">Weak areas to revise</p><div className="mt-1 flex flex-wrap gap-1">{result.weakAreas.map((w) => <Badge key={w} tone="amber">{w}</Badge>)}</div></div>}
      {result.recommendedRevision.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-slate-600">{result.recommendedRevision.map((r) => <li key={r}>{r}</li>)}</ul>}

      <h4 className="mt-4 font-semibold">Review answers & solutions</h4>
      <div className="mt-2 space-y-2">
        {result.perQuestion.map((p, i) => (
          <div key={p.questionId} className={`rounded-xl border p-3 text-sm ${p.correct ? "border-green-200 bg-green-50" : p.unanswered ? "border-slate-200 bg-slate-50" : "border-red-200 bg-red-50"}`}>
            <p className="font-medium">{i + 1}. {p.correct ? "✓" : p.unanswered ? "○" : "✗"} {p.topic}</p>
            {p.yourAnswer && <p className="mt-1 text-slate-600">Your answer: {p.yourAnswer}</p>}
            <p className="mt-1"><span className="font-semibold">Correct answer:</span> {p.correctAnswer}</p>
            {p.explanation && <p className="mt-1 text-slate-600">{p.explanation}</p>}
          </div>
        ))}
      </div>
      <div className="mt-4"><Button variant="ghost" onClick={onRestart}>Practise again</Button></div>
      <p className="mt-3 text-xs text-slate-500">Incorrect answers were saved to your Mistake Notebook and scheduled for revision. Marks shown are for objective questions; review short answers yourself.</p>
    </Card>
  );
}
