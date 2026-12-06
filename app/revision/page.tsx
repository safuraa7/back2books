"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, Button, Badge, EmptyState } from "@/components/ui";
import { loadProgress, reviewCardById, reviewMistake, updateProgress, addCard } from "@/lib/progress";
import { dueCards } from "@/lib/srs";
import { seedFoundationMaths } from "@/lib/content";
import type { Flashcard, Mistake } from "@/lib/types";
import type { Grade } from "@/lib/srs";

export default function RevisionCentre() {
  const [state, setState] = useState(() => loadProgress());
  const refresh = () => setState(loadProgress());

  useEffect(() => {
    const s = loadProgress();
    if (s.cards.length === 0) { seedCards(); refresh(); }
  }, []);

  const due = useMemo(() => dueCards(state.cards), [state.cards]);
  const mistakesDue = useMemo(() => state.mistakes.filter((m) => m.scheduledReviewAt <= new Date().toISOString().slice(0, 10)), [state.mistakes]);

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">Revision Centre</h1><p className="mt-1 text-sm text-slate-600">Active recall · spaced repetition · retrieval practice · interleaved practice. Forgotten cards come back sooner; remembered ones later. Retention measured after days, not just immediate recall.</p></header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="text-center"><p className="text-2xl font-bold">{due.length}</p><p className="text-xs text-slate-500">Cards due now</p></Card>
        <Card className="text-center"><p className="text-2xl font-bold">{state.cards.length}</p><p className="text-xs text-slate-500">Total cards</p></Card>
        <Card className="text-center"><p className="text-2xl font-bold">{mistakesDue.length}</p><p className="text-xs text-slate-500">Mistakes due</p></Card>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-bold">Spaced-repetition flashcards</h2>
        {due.length === 0 ? <EmptyState title="No cards due" body="Great! Come back later. You can also add your own cards." /> : <FlashcardReviewer cards={due} onGrade={(id, g) => { reviewCardById(id, g); refresh(); }} />}
        <div className="mt-3 flex flex-wrap gap-1"><Badge>Formula cards</Badge><Badge>Vocabulary</Badge><Badge>Definitions</Badge><Badge>Q&amp;A</Badge><Badge>Fill-in-blanks</Badge><Badge>Match</Badge><Badge>MCQ</Badge><Badge>True/False</Badge><Badge>Diagram labelling</Badge><Badge>Timeline</Badge></div>
        <AddCard onAdd={() => refresh()} />
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Mistake Notebook</h2>
        <p className="mb-2 text-sm text-slate-600">Every incorrect answer saved with correct explanation, concept, recommended lesson, scheduled re-practice &amp; revision. No shame.</p>
        {state.mistakes.length === 0 ? <EmptyState title="No mistakes yet" body="Incorrect answers from quizzes are added automatically." /> : (
          <div className="space-y-2">{state.mistakes.slice(0, 50).map((m) => <MistakeRow key={m.id} m={m} onReview={(ok) => { reviewMistake(m.id, ok); refresh(); }} />)}</div>
        )}
      </section>
    </div>
  );
}

function FlashcardReviewer({ cards, onGrade }: { cards: Flashcard[]; onGrade: (id: string, g: Grade) => void }) {
  const [i, setI] = useState(0); const [show, setShow] = useState(false);
  const c = cards[i % cards.length];
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between"><Badge>{c.kind}</Badge><span className="text-xs text-slate-500">{i + 1}/{cards.length} · interval {c.interval}d</span></div>
      <p className="text-lg font-medium">{c.front}</p>
      {show ? <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-900">{c.back}</p> : <Button variant="ghost" className="mt-3" onClick={() => setShow(true)}>Show answer</Button>}
      {show && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="danger" onClick={() => { onGrade(c.id, "again"); next(); }}>Again</Button>
          <Button variant="ghost" onClick={() => { onGrade(c.id, "hard"); next(); }}>Hard</Button>
          <Button onClick={() => { onGrade(c.id, "good"); next(); }}>Good</Button>
          <Button variant="accent" onClick={() => { onGrade(c.id, "easy"); next(); }}>Easy</Button>
        </div>
      )}
    </Card>
  );
  function next() { setShow(false); setI((x) => x + 1); }
}

function MistakeRow({ m, onReview }: { m: Mistake; onReview: (ok: boolean) => void }) {
  return (
    <Card className="text-sm">
      <p className="font-medium">{m.question}</p>
      <p className="mt-1 text-red-700">Your answer: {m.yourAnswer || "(blank)"}</p>
      <p className="mt-1 text-green-700">Correct: {m.correctAnswer}</p>
      <p className="mt-1 text-slate-600">{m.explanation}</p>
      <p className="mt-1 text-xs text-slate-500">Concept: {m.concept} · seen {m.timesSeen} · corrected {m.timesCorrected} · next review {m.scheduledReviewAt}</p>
      <div className="mt-2 flex gap-2"><Button variant="ghost" onClick={() => onReview(true)}>Got it now</Button><Button variant="ghost" onClick={() => onReview(false)}>Still not sure</Button></div>
    </Card>
  );
}

function AddCard({ onAdd }: { onAdd: () => void }) {
  const [front, setFront] = useState(""); const [back, setBack] = useState("");
  return <Card className="mt-3"><p className="text-sm font-semibold">Add a card</p><input value={front} onChange={(e) => setFront(e.target.value)} placeholder="Front" className="mt-1 w-full rounded-lg border p-2 text-sm" /><input value={back} onChange={(e) => setBack(e.target.value)} placeholder="Back" className="mt-1 w-full rounded-lg border p-2 text-sm" /><Button className="mt-2" onClick={() => { if (!front.trim()) return; addCard({ id: "c-" + Date.now(), kind: "qa", front, back, ease: 2.5, interval: 0, repetitions: 0, dueAt: new Date().toISOString().slice(0, 10) }); setFront(""); setBack(""); onAdd(); }}>Add</Button></Card>;
}

function seedCards() {
  const cards: Flashcard[] = [];
  const today = new Date().toISOString().slice(0, 10);
  for (const ch of seedFoundationMaths()) for (const t of ch.topics) for (const l of t.lessons) {
    cards.push({ id: "seed-" + l.id, kind: "definition", subjectId: "maths", chapterId: ch.id, front: l.title.en, back: l.simpleExplanation, ease: 2.5, interval: 0, repetitions: 0, dueAt: today, source: { kind: "starter" } });
    for (const k of l.keyTerms ?? []) cards.push({ id: "seed-k-" + l.id + "-" + k.term, kind: "vocabulary", subjectId: "maths", chapterId: ch.id, front: k.term, back: k.meaning, ease: 2.5, interval: 0, repetitions: 0, dueAt: today });
    for (const f of l.formulas) cards.push({ id: "seed-f-" + f.id, kind: "formula", subjectId: "maths", chapterId: ch.id, front: f.name, back: f.expression + " — " + f.meaning, ease: 2.5, interval: 0, repetitions: 0, dueAt: today });
  }
  updateProgress((s) => ({ ...s, cards }));
}
