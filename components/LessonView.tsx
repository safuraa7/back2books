"use client";

import type { Lesson, Question } from "@/lib/types";
import { Card, Badge } from "./ui";
import { Quiz } from "./Quiz";
import { SpeakButton } from "./SpeakButton";
import { markChapterComplete, track } from "@/lib/progress";
import { useSettings } from "@/lib/settings";

export function LessonView({ lesson, chapterId, chapterTitle, sourceLabel }: { lesson: Lesson; chapterId?: string; chapterTitle?: string; sourceLabel?: string }) {
  const { settings, t } = useSettings();
  const lang = settings.teachingLang;
  const explanation = lesson.explanations?.[lang] ?? lesson.simpleExplanation;

  return (
    <article className="prose-simple">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{lesson.title.en}</h1>
            {chapterTitle && <p className="text-sm text-slate-500">{t("chapter")}: {chapterTitle}</p>}
          </div>
          <SpeakButton text={explanation} lang={lang} />
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge tone={lesson.source.kind === "starter" || lesson.source.kind === "ai-generated" ? "amber" : "green"}>{sourceLabel ?? sourceKindLabel(lesson.source.kind)}</Badge>
          {lesson.estimatedMinutes ? <Badge tone="slate">~{lesson.estimatedMinutes} min</Badge> : null}
          {lesson.difficulty ? <Badge tone="blue">{lesson.difficulty}</Badge> : null}
        </div>
        {lesson.source.kind === "starter" && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{t("starterContentNote")}</p>}
      </Card>

      <Card className="mt-4">
        <h2 className="text-lg font-bold">1. What it means</h2>
        <p className="mt-2">{explanation}</p>
      </Card>

      {lesson.whyNeeded && <Card className="mt-4"><h2 className="text-lg font-bold">2. Why it is needed</h2><p className="mt-2">{lesson.whyNeeded}</p></Card>}
      {lesson.realLifeExample && <Card className="mt-4"><h2 className="text-lg font-bold">3. Real-life example</h2><p className="mt-2">{lesson.realLifeExample}</p></Card>}
      {lesson.visualExplanation && <Card className="mt-4"><h2 className="text-lg font-bold">4. Picture it</h2><p className="mt-2">{lesson.visualExplanation}</p></Card>}

      {lesson.keyTerms && lesson.keyTerms.length > 0 && (
        <Card className="mt-4">
          <h2 className="text-lg font-bold">Key words</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {lesson.keyTerms.map((k, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3 text-sm">
                <p className="font-semibold">{k.term}{k.transliteration ? <span className="ml-1 text-slate-500">({k.transliteration})</span> : null} <SpeakButton text={k.term} lang={lesson.title.en ? "te" : "en"} label="" /></p>
                <p className="mt-1">{k.meaning}</p>
                {k.pronunciation && <p className="text-xs text-slate-500">Pronunciation: {k.pronunciation}</p>}
                {k.example && <p className="text-xs text-slate-500">Example: {k.example}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {lesson.formulas.length > 0 && (
        <Card className="mt-4">
          <h2 className="text-lg font-bold">Formulas</h2>
          {lesson.formulas.map((f) => (
            <div key={f.id} className="mt-3 rounded-xl border border-slate-200 p-3">
              <p className="font-semibold">{f.name}</p>
              <p className="mt-1 rounded bg-slate-50 p-2 font-mono text-lg">{f.expression}</p>
              <p className="mt-1 text-sm">{f.meaning}</p>
              {f.symbols.length > 0 && <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">{f.symbols.map((s, i) => <li key={i}><span className="font-mono">{s.symbol}</span> = {s.meaning}{s.unit ? ` (${s.unit})` : ""}</li>)}</ul>}
              <p className="mt-1 text-xs"><span className="font-semibold">When to use:</span> {f.whenToUse}</p>
              {f.units && <p className="text-xs text-slate-500">Units: {f.units}</p>}
              {f.commonMistakes && f.commonMistakes.length > 0 && <p className="mt-1 text-xs text-red-700">Common mistakes: {f.commonMistakes.join("; ")}</p>}
            </div>
          ))}
        </Card>
      )}

      {lesson.solvedExamples.length > 0 && (
        <Card className="mt-4">
          <h2 className="text-lg font-bold">5. Step-by-step solved examples</h2>
          {lesson.solvedExamples.map((s, i) => (
            <div key={i} className="mt-3 rounded-xl border border-slate-200 p-3 text-sm">
              <p className="font-semibold">Problem: {s.problem}</p>
              <ol className="mt-1 list-decimal pl-5">{s.steps.map((st, j) => <li key={j}>{st}</li>)}</ol>
              <p className="mt-1 font-semibold text-green-700">Answer: {s.answer}</p>
            </div>
          ))}
        </Card>
      )}

      {lesson.memoryTips && lesson.memoryTips.length > 0 && <Card className="mt-4"><h2 className="text-lg font-bold">Remember</h2><ul className="mt-1 list-disc pl-5 text-sm">{lesson.memoryTips.map((m, i) => <li key={i}>{m}</li>)}</ul></Card>}
      {lesson.commonMistakes && lesson.commonMistakes.length > 0 && <Card className="mt-4"><h2 className="text-lg font-bold">Common mistakes to avoid</h2><ul className="mt-1 list-disc pl-5 text-sm text-red-700">{lesson.commonMistakes.map((m, i) => <li key={i}>{m}</li>)}</ul></Card>}

      {lesson.easyPractice.length > 0 && <section className="mt-4"><h2 className="text-lg font-bold">6. Easy practice</h2><div className="mt-2"><Quiz questions={lesson.easyPractice} kind="topic" title="Easy practice" chapterId={chapterId} /></div></section>}
      {lesson.shortTest.length > 0 && <section className="mt-4"><h2 className="text-lg font-bold">7. Short test</h2><div className="mt-2"><Quiz questions={lesson.shortTest} kind="topic" title="Short test" chapterId={chapterId} /></div></section>}

      {(lesson.boardQuestions.length > 0 || lesson.previousYearQuestions.length > 0) && (
        <Card className="mt-4">
          <h2 className="text-lg font-bold">8. Board & previous-year questions</h2>
          {lesson.boardQuestions.length > 0 && <QuestionList title="Board questions" questions={lesson.boardQuestions} />}
          {lesson.previousYearQuestions.length > 0 && <QuestionList title="Previous-year questions" questions={lesson.previousYearQuestions} />}
          <p className="mt-2 text-xs text-slate-500">Only shown if verified from uploaded sources. Nothing is invented.</p>
        </Card>
      )}

      {chapterId && <div className="mt-4"><button className="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700" onClick={() => { markChapterComplete(chapterId); track("chapter-complete", { chapterId }); }}>Mark chapter complete ✓</button></div>}
    </article>
  );
}

function QuestionList({ title, questions }: { title: string; questions: Question[] }) {
  return (
    <div className="mt-2">
      <p className="text-sm font-semibold">{title}</p>
      <ul className="mt-1 space-y-1 text-sm">
        {questions.map((q) => <li key={q.id} className="rounded-lg border border-slate-200 p-2">{q.text} <span className="text-slate-500">[{q.marks}]</span>{q.year ? <span className="ml-1 text-xs text-slate-500">({q.year})</span> : null}<p className="mt-1 text-xs text-green-700">Answer: {q.answer}</p></li>)}
      </ul>
    </div>
  );
}

function sourceKindLabel(k: string): string {
  if (k === "starter") return "Starter (not official)";
  if (k === "official-syllabus" || k === "textbook") return "Official source";
  if (k === "ai-generated") return "AI-generated";
  return k;
}
