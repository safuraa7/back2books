"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, Button, Badge, EmptyState, ProgressBar } from "@/components/ui";
import { loadProgress, reviewCardById, reviewMistake, updateProgress, addCard, emptyProgress } from "@/lib/progress";
import { dueCards, retentionEstimate, dayKey, isDue } from "@/lib/srs";
import { allChapters } from "@/lib/courses";
import { SUBJECTS } from "@/lib/content";
import type { Flashcard, Mistake, SubjectCode } from "@/lib/types";
import type { Grade } from "@/lib/srs";

const CONFIDENCE: { grade: Grade; label: string; hint: string; tone: string }[] = [
  { grade: "again", label: "Again", hint: "No idea", tone: "bg-red-50 text-red-700 hover:bg-red-100" },
  { grade: "hard", label: "Hard", hint: "Struggled", tone: "bg-amber-50 text-amber-800 hover:bg-amber-100" },
  { grade: "good", label: "Good", hint: "Got it", tone: "bg-brand-50 text-brand-700 hover:bg-brand-100" },
  { grade: "easy", label: "Easy", hint: "Instant", tone: "bg-green-50 text-green-700 hover:bg-green-100" },
];

export default function MemoryLab() {
  const [state, setState] = useState(emptyProgress);
  const [subject, setSubject] = useState<SubjectCode | "all">("all");
  const [tab, setTab] = useState<"review" | "browse" | "mistakes">("review");
  const [drill, setDrill] = useState<{ label: string; subjectId?: SubjectCode; chapterId?: string } | null>(null);
  const refresh = () => setState(loadProgress());

  useEffect(() => {
    const s = loadProgress();
    if (s.cards.length === 0) { seedCards(); setState(loadProgress()); }
    else setState(s);
  }, []);

  const cards = useMemo(() => subject === "all" ? state.cards : state.cards.filter((c) => c.subjectId === subject), [state.cards, subject]);
  const due = useMemo(() => dueCards(cards), [cards]);
  const queue = useMemo(() => {
    if (!drill) return due;
    return cards.filter((c) => (drill.chapterId ? c.chapterId === drill.chapterId : c.subjectId === drill.subjectId));
  }, [cards, due, drill]);
  const todayKey = dayKey();
  const mistakesDue = useMemo(() => state.mistakes.filter((m) => m.scheduledReviewAt <= todayKey), [state.mistakes, todayKey]);
  const weakTopics = useMemo(() => {
    const map = new Map<string, { label: string; subjectId?: SubjectCode; chapterId?: string; count: number; corrected: number }>();
    for (const m of state.mistakes) {
      const key = m.chapterId ?? m.topic ?? m.concept ?? "general";
      const label = m.topic ?? m.concept ?? m.chapterId ?? "General";
      const row = map.get(key) ?? { label, subjectId: m.subjectId, chapterId: m.chapterId, count: 0, corrected: 0 };
      row.count++; if (m.timesCorrected > 0) row.corrected++;
      map.set(key, row);
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [state.mistakes]);
  const retention = state.cards.filter((c) => c.retainedAfterDays !== undefined);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">Memory Lab</p>
          <h1 className="mt-1 text-3xl font-bold">🧠 Remember what you learn</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">Active recall, spaced repetition and confidence marking. Cards you find hard come back sooner; cards you know move further away. Mistakes become cards automatically.</p>
        </div>
        <div className="flex gap-2">
          <LinkButton href="/tests" label="Take a quiz" />
          <LinkButton href="/teacher" label="Ask the teacher" />
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat value={due.length} label="Due now" tone="amber" />
        <MiniStat value={cards.length} label={subject === "all" ? "All cards" : "Cards in subject"} />
        <MiniStat value={mistakesDue.length} label="Mistakes to revisit" tone="red" />
        <MiniStat value={retention.length ? `${Math.round((retention.filter((c) => (c.retainedAfterDays ?? 0) >= c.interval).length / retention.length) * 100)}%` : "—"} label="Measured retention" tone="green" />
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl bg-slate-100 p-1">
          {(["review", "browse", "mistakes"] as const).map((x) => (
            <button key={x} onClick={() => setTab(x)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize ${tab === x ? "bg-white shadow-sm" : "text-slate-500"}`}>
              {x === "review" ? `Review (${queue.length})` : x === "browse" ? `All cards (${cards.length})` : `Mistakes (${state.mistakes.length})`}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <select value={subject} onChange={(e) => { setSubject(e.target.value as SubjectCode | "all"); setDrill(null); }} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" aria-label="Filter by subject">
          <option value="all">All subjects</option>
          {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name.en}</option>)}
        </select>
      </div>

      {tab === "review" && (
        <section className="space-y-3">
          {drill && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-sm">
              <span><span className="font-semibold">Topic drill:</span> {drill.label}</span>
              <button onClick={() => setDrill(null)} className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-brand-700">Clear drill</button>
            </div>
          )}
          {queue.length === 0 ? (
            <EmptyState
              title={drill ? "No cards for this topic yet" : "Nothing due right now 🎉"}
              body={drill ? "Complete the related lesson to add cards, or clear the drill to review everything." : "You can browse all cards, add your own, or revisit mistakes."}
              action={<Button onClick={() => { setDrill(null); setTab("browse"); }}>Browse cards</Button>}
            />
          ) : (
            <FlashcardReviewer key={`${subject}-${drill?.chapterId ?? "all"}-${queue.length}`} cards={queue} onGrade={(id, g) => { reviewCardById(id, g); refresh(); }} />
          )}
        </section>
      )}

      {tab === "browse" && (
        <section>
          {cards.length === 0 ? <EmptyState title="No cards for this subject" body="Complete a lesson or add a card below." /> : (
            <div className="grid gap-2 sm:grid-cols-2">
              {cards.slice(0, 60).map((c) => (
                <Card key={c.id} className="text-sm">
                  <div className="flex items-start justify-between gap-2"><p className="font-semibold">{c.front}</p><Badge tone={isDue(c) ? "amber" : "green"}>{isDue(c) ? "due" : "scheduled"}</Badge></div>
                  <p className="mt-1 text-slate-600">{c.back}</p>
                  <p className="mt-2 text-xs text-slate-400">{c.kind}{c.subjectId ? ` · ${c.subjectId}` : ""} · interval {c.interval}d</p>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "mistakes" && (
        <section className="space-y-3">
          <p className="text-sm text-slate-600">Every incorrect quiz answer is saved with the explanation, concept and a scheduled re-practice. No shame — mistakes are how learning happens.</p>
          {state.mistakes.length === 0 ? <EmptyState title="No mistakes yet" body="Incorrect answers from quizzes appear here automatically." /> : (
            <div className="space-y-2">{state.mistakes.slice(0, 50).map((m) => <MistakeRow key={m.id} m={m} onReview={(ok) => { reviewMistake(m.id, ok); refresh(); }} />)}</div>
          )}
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-bold">🔍 Weak topics</h2>
          <p className="mt-1 text-xs text-slate-500">Built from your real quiz mistakes, most frequent first.</p>
          {weakTopics.length === 0 ? <p className="mt-3 text-sm text-slate-500">Take a quiz to discover weak topics.</p> : (
            <div className="mt-3 space-y-2">
              {weakTopics.map((w) => (
                <div key={w.label} className="text-sm">
                  <div className="flex items-center justify-between gap-2"><span className="font-medium">{w.label}</span><span className="text-xs text-slate-500">{w.corrected}/{w.count} corrected</span></div>
                  <ProgressBar value={w.count ? (w.corrected / w.count) * 100 : 0} />
                  <button onClick={() => { setSubject(w.subjectId ?? "all"); setDrill({ label: w.label, subjectId: w.subjectId, chapterId: w.chapterId }); setTab("review"); }} className="mt-1 text-xs font-semibold text-brand-700 underline">Drill this topic →</button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="font-bold">✨ Mnemonic helper</h2>
          <p className="mt-1 text-xs text-slate-500">Turn key words into a memorable phrase. A study aid, not official content.</p>
          <MnemonicMaker />
        </Card>
      </section>

      <AddCard subjects={SUBJECTS.map((s) => ({ id: s.id, name: s.name.en }))} onAdd={refresh} />
    </div>
  );
}

function LinkButton({ href, label }: { href: string; label: string }) {
  return <a href={href} className="inline-flex items-center rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200">{label}</a>;
}

function MiniStat({ value, label, tone = "slate" }: { value: number | string; label: string; tone?: "slate" | "amber" | "red" | "green" }) {
  const color = { slate: "text-slate-900", amber: "text-amber-600", red: "text-red-600", green: "text-green-600" }[tone];
  return <Card className="text-center"><p className={`text-3xl font-bold ${color}`}>{value}</p><p className="mt-1 text-xs text-slate-500">{label}</p></Card>;
}

function FlashcardReviewer({ cards, onGrade }: { cards: Flashcard[]; onGrade: (id: string, g: Grade) => void }) {
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const c = cards[i % cards.length];
  if (!c) return null;
  const retention = retentionEstimate(c);
  const subj = SUBJECTS.find((s) => s.id === c.subjectId);

  function next() { setShow(false); setI((x) => x + 1); }

  return (
    <Card className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-1">
          <Badge tone="purple">{c.kind}</Badge>
          {subj && <Badge>{subj.name.en}</Badge>}
          {c.chapterId && <Badge>{c.chapterId}</Badge>}
        </div>
        <span className="text-xs text-slate-500">{i + 1} of {cards.length}</span>
      </div>
      <ProgressBar value={((i % cards.length) / Math.max(1, cards.length)) * 100} />

      <div className="mt-5 min-h-[140px] rounded-2xl bg-slate-50 p-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Question</p>
        <p className="mt-2 text-xl font-semibold text-slate-900">{c.front}</p>
        {show ? (
          <div className="mt-4 rounded-xl bg-white p-4 text-left text-sm text-slate-700 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-green-600">Answer</p>
            <p className="mt-1 text-base text-slate-900">{c.back}</p>
            <p className="mt-2 text-xs text-slate-400">Next review in {c.interval} day{c.interval === 1 ? "" : "s"} · ease {c.ease.toFixed(2)} · estimated retention {retention.immediate}%</p>
          </div>
        ) : (
          <Button className="mt-5" onClick={() => setShow(true)}>Reveal answer</Button>
        )}
      </div>

      {show && (
        <div className="mt-4">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400">How confident were you?</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CONFIDENCE.map((x) => (
              <button key={x.grade} onClick={() => { onGrade(c.id, x.grade); next(); }} className={`rounded-xl px-3 py-2.5 text-sm font-bold ${x.tone}`}>
                {x.label}<span className="block text-[11px] font-normal opacity-70">{x.hint}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-xs text-slate-400">Be honest — the schedule adapts to you.</p>
        </div>
      )}
    </Card>
  );
}

function MnemonicMaker() {
  const [words, setWords] = useState("");
  const list = words.split(/[,\n]+/).map((w) => w.trim()).filter(Boolean).slice(0, 10);
  const letters = list.map((w) => w[0]?.toUpperCase()).join("");
  const [phrase, setPhrase] = useState("");

  return (
    <div className="mt-3">
      <label className="text-sm font-medium">Key words (comma separated)</label>
      <textarea value={words} onChange={(e) => setWords(e.target.value)} rows={2} placeholder="e.g. Nucleus, Cytoplasm, Membrane" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      {letters && (
        <div className="mt-2 rounded-xl bg-brand-50 p-3 text-sm">
          <p><span className="font-semibold">First letters:</span> <span className="font-mono text-base">{letters}</span></p>
          <p className="mt-1 text-xs text-slate-600">Make each letter the start of a word in a silly sentence you will remember.</p>
        </div>
      )}
      <div className="mt-2 flex gap-2">
        <input value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder="Write your mnemonic sentence…" className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <Button variant="ghost" onClick={() => setPhrase("")}>Clear</Button>
      </div>
      {phrase && <p className="mt-2 rounded-xl bg-green-50 p-3 text-sm text-green-900">🔁 Repeat: “{phrase}” → {list.join(", ")}</p>}
    </div>
  );
}

function MistakeRow({ m, onReview }: { m: Mistake; onReview: (ok: boolean) => void }) {
  return (
    <Card className="text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-medium">{m.question}</p>
        <Badge tone={m.scheduledReviewAt <= dayKey() ? "amber" : "slate"}>{m.scheduledReviewAt <= dayKey() ? "due" : `review ${m.scheduledReviewAt}`}</Badge>
      </div>
      <p className="mt-1 text-red-700">Your answer: {m.yourAnswer || "(blank)"}</p>
      <p className="mt-1 text-green-700">Correct: {m.correctAnswer}</p>
      <p className="mt-1 text-slate-600">{m.explanation}</p>
      <p className="mt-1 text-xs text-slate-500">Concept: {m.concept} · seen {m.timesSeen} · corrected {m.timesCorrected}</p>
      <div className="mt-2 flex gap-2"><Button variant="ghost" onClick={() => onReview(true)}>Got it now</Button><Button variant="ghost" onClick={() => onReview(false)}>Still not sure</Button></div>
    </Card>
  );
}

function AddCard({ subjects, onAdd }: { subjects: { id: string; name: string }[]; onAdd: () => void }) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [subjectId, setSubjectId] = useState("");

  function add() {
    if (!front.trim() || !back.trim()) return;
    const card: Flashcard = {
      id: "c-" + Date.now(), kind: "qa", subjectId: subjectId ? (subjectId as SubjectCode) : undefined,
      front: front.trim(), back: back.trim(), ease: 2.5, interval: 0, repetitions: 0,
      dueAt: dayKey(), source: { kind: "starter", note: "Student-created card" },
    };
    addCard(card);
    setFront(""); setBack(""); onAdd();
  }

  return (
    <Card>
      <h2 className="font-bold">Add your own card</h2>
      <p className="mt-1 text-xs text-slate-500">Turn any definition, formula or word into a card.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <input value={front} onChange={(e) => setFront(e.target.value)} placeholder="Front (question / term)" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input value={back} onChange={(e) => setBack(e.target.value)} placeholder="Back (answer / meaning)" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" aria-label="Subject">
          <option value="">No subject</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <Button onClick={add} disabled={!front.trim() || !back.trim()}>Add card</Button>
      </div>
    </Card>
  );
}

function seedCards() {
  const cards: Flashcard[] = [];
  const today = dayKey();
  outer: for (const ch of allChapters()) for (const t of ch.topics) for (const l of t.lessons) {
    cards.push({ id: "seed-" + l.id, kind: "definition", subjectId: ch.subjectId, chapterId: ch.id, front: l.title.en, back: l.simpleExplanation, ease: 2.5, interval: 0, repetitions: 0, dueAt: today, source: { kind: "starter" } });
    for (const k of l.keyTerms ?? []) { cards.push({ id: "seed-k-" + l.id + "-" + k.term, kind: "vocabulary", subjectId: ch.subjectId, chapterId: ch.id, front: k.term, back: k.meaning + (k.example ? ` (Example: ${k.example})` : ""), ease: 2.5, interval: 0, repetitions: 0, dueAt: today, source: { kind: "starter" } }); if (cards.length >= 40) break outer; }
    for (const f of l.formulas) { cards.push({ id: "seed-f-" + f.id, kind: "formula", subjectId: ch.subjectId, chapterId: ch.id, front: f.name, back: f.expression + " — " + f.meaning, ease: 2.5, interval: 0, repetitions: 0, dueAt: today, source: { kind: "starter" } }); if (cards.length >= 40) break outer; }
    if (l.memoryTips?.length) { cards.push({ id: "seed-m-" + l.id, kind: "qa", subjectId: ch.subjectId, chapterId: ch.id, front: `Memory tip for ${l.title.en}?`, back: l.memoryTips.join(" "), ease: 2.5, interval: 0, repetitions: 0, dueAt: today, source: { kind: "starter" } }); if (cards.length >= 40) break outer; }
  }
  updateProgress((s) => ({ ...s, cards }));
}
