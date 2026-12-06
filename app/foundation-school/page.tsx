"use client";

import { useState } from "react";
import { FOUNDATION_MATH_TOPICS, seedFoundationMaths, TELUGU_VOWELS, TELUGU_CONSONANTS, TELUGU_VOWEL_SIGNS, GUNINTHALU_EXAMPLE } from "@/lib/content";
import { Card, Badge, Button } from "@/components/ui";
import { LessonView } from "@/components/LessonView";
import { Quiz } from "@/components/Quiz";
import { SpeakButton } from "@/components/SpeakButton";
import { useSettings } from "@/lib/settings";
import { starterQuestion } from "@/lib/content";
import type { Lang } from "@/lib/types";

const TABS = ["math-zero", "english", "telugu-zero", "reading"] as const;
type Tab = (typeof TABS)[number];

export default function FoundationSchool() {
  const [tab, setTab] = useState<Tab>("math-zero");
  const { settings, t } = useSettings();
  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">🌱 {t("foundationSchool")}</h1><p className="mt-1 text-sm text-slate-600">Start from absolute zero. No prior knowledge assumed. Learn at your own pace; repeat anything.</p></header>
      <p className="text-sm">Teaching language: <span className="font-semibold">{settings.teachingLang}</span> · change in <a href="/settings" className="text-brand-700 underline">settings</a>.</p>
      <div className="flex flex-wrap gap-2">
        <TabBtn id="math-zero" tab={tab} set={setTab} label="Maths from zero" />
        <TabBtn id="english" tab={tab} set={setTab} label="English basics" />
        <TabBtn id="telugu-zero" tab={tab} set={setTab} label="తెలుగు Telugu from zero" />
        <TabBtn id="reading" tab={tab} set={setTab} label="Reading & writing" />
      </div>
      {tab === "math-zero" && <MathZero />}
      {tab === "english" && <EnglishBasics />}
      {tab === "telugu-zero" && <TeluguZero teachingLang={settings.teachingLang} />}
      {tab === "reading" && <ReadingWriting />}
    </div>
  );
}

function TabBtn<T extends string>({ id, tab, set, label }: { id: T; tab: T; set: (t: T) => void; label: string }) {
  return <button onClick={() => set(id)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === id ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}>{label}</button>;
}

function MathZero() {
  const chapters = seedFoundationMaths();
  const [open, setOpen] = useState<string | null>(chapters[0].id);
  return (
    <div className="space-y-3">
      <Card><p className="font-semibold">Mathematics — learn from absolute zero</p><p className="mt-1 text-sm text-slate-600">Number recognition → addition → subtraction → multiplication → division → tables → fractions → decimals → integers → rational numbers → algebra…</p></Card>
      <Card><p className="font-semibold">Full progressive path</p><div className="mt-2 flex flex-wrap gap-1">{FOUNDATION_MATH_TOPICS.map((t) => <Badge key={t}>{t}</Badge>)}</div><p className="mt-2 text-xs text-slate-500">Later topics (algebra → trigonometry → statistics) are in Mathematics once foundations are solid; full syllabus from uploaded official materials.</p></Card>
      {chapters.map((c) => (
        <Card key={c.id}>
          <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
            <span className="font-semibold">{c.number}. {c.title.en}</span><span>{open === c.id ? "−" : "+"}</span>
          </button>
          {open === c.id && <div className="mt-3"><LessonView lesson={c.topics[0].lessons[0]} chapterId={c.id} chapterTitle={c.title.en} /></div>}
        </Card>
      ))}
    </div>
  );
}

function EnglishBasics() {
  const grammar = ["Parts of speech", "Nouns", "Pronouns", "Verbs", "Adjectives", "Adverbs", "Tenses", "Articles", "Prepositions", "Conjunctions", "Active & passive voice", "Direct & indirect speech", "Sentence construction"];
  const qs = [
    starterQuestion({ text: "Choose: She ___ (go/goes) to school.", answer: "goes", subjectId: "english", type: "fill-blank", explanation: "Third person singular present adds -s." }),
    starterQuestion({ text: "Identify the noun: 'The cat sleeps.'", answer: "cat", subjectId: "english", explanation: "A noun names a person/place/thing." }),
  ];
  return (
    <div className="space-y-3">
      <Card><p className="font-semibold">English from the alphabet</p><p className="mt-1 text-sm text-slate-600">Alphabet & reading fundamentals → basic vocabulary → grammar → sentence construction → comprehension → letter writing → essays → board answer-writing.</p><p className="mt-1 text-xs text-slate-500">Full prescribed English syllabus is loaded from your uploaded official materials. Nothing is invented.</p></Card>
      <Card><p className="font-semibold">Alphabet</p><div className="mt-2 flex flex-wrap gap-1 font-mono text-lg">{"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((c) => <span key={c} className="rounded border border-slate-200 px-2 py-1">{c}</span>)}</div></Card>
      <Card><p className="font-semibold">Grammar map</p><div className="mt-2 flex flex-wrap gap-1">{grammar.map((g) => <Badge key={g}>{g}</Badge>)}</div></Card>
      <Card><p className="font-semibold">Letter writing</p><p className="mt-1 text-sm text-slate-600">Formal & informal letters, notices, paragraphs, essays. Formats & model answers in <a href="/answer-trainer" className="text-brand-700 underline">Answer-Writing Trainer</a>.</p></Card>
      <Quiz questions={qs} kind="topic" title="English basics" subjectId="english" />
    </div>
  );
}

function TeluguZero({ teachingLang }: { teachingLang: Lang }) {
  const [section, setSection] = useState<"vowels" | "consonants" | "guninthalu">("vowels");
  const [consonant, setConsonant] = useState("క");
  const explainLangName = { en: "English", te: "తెలుగు", hi: "हिन्दी", ur: "اردو" }[teachingLang];
  return (
    <div className="space-y-3">
      <Card className="border-brand-200 bg-brand-50">
        <p className="font-semibold font-telugu">తెలుగు Zero-to-SSC — Telugu from zero</p>
        <p className="mt-1 text-sm">You may know <strong>{explainLangName}</strong> but no Telugu. We teach the alphabet, pronunciation, writing, grammar & reading through {explainLangName}. Original Telugu is always preserved. No prior Telugu knowledge assumed.</p>
        <p className="mt-1 text-xs text-slate-600">Audio uses your browser's speech. Letter-by-letter recognition, writing practice & vocabulary games included. Full prescribed Telugu textbook chapters load from uploaded official materials.</p>
      </Card>
      <div className="flex flex-wrap gap-2">
        <TabBtn id="vowels" tab={section} set={setSection} label="అచ్చులు Vowels" />
        <TabBtn id="consonants" tab={section} set={setSection} label="హల్లులు Consonants" />
        <TabBtn id="guninthalu" tab={section} set={setSection} label="గుణింతాలు Guninthalu" />
      </div>

      {section === "vowels" && (
        <Card><h2 className="font-bold font-telugu">అచ్చులు (Vowels) — {TELUGU_VOWELS.length}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {TELUGU_VOWELS.map((v, i) => <LetterCard key={i} letter={v.letter} sound={v.sound} translit={v.translit} sub={v.name} lang="te" />)}
          </div>
        </Card>
      )}
      {section === "consonants" && (
        <Card><h2 className="font-bold font-telugu">హల్లులు (Consonants)</h2>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            {TELUGU_CONSONANTS.map((c, i) => <LetterCard key={i} letter={c.letter} sound={c.sound} translit={c.translit} lang="te" />)}
          </div>
          <p className="mt-2 text-xs text-slate-500">Consonant order can vary slightly by textbook; verify with your official Telangana textbook.</p>
        </Card>
      )}
      {section === "guninthalu" && (
        <Card><h2 className="font-bold font-telugu">గుణింతాలు (Guninthalu)</h2>
          <p className="mt-1 text-sm text-slate-600">A consonant + vowel sign. Example consonant:</p>
          <select value={consonant} onChange={(e) => setConsonant(e.target.value)} className="mt-1 rounded-lg border px-2 py-1 font-telugu text-lg">
            {TELUGU_CONSONANTS.slice(0, 34).map((c) => <option key={c.letter} value={c.letter}>{c.letter}</option>)}
          </select>
          <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {TELUGU_VOWEL_SIGNS.map((v, i) => { const combo = v.example.replace(/క/g, consonant); return <LetterCard key={i} letter={combo.split(" = ").pop() ?? combo} sound={v.vowel} translit={v.sign} sub={v.note} lang="te" />; })}
          </div>
          <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold">క example table</summary><ul className="mt-1 list-disc pl-5 text-sm">{GUNINTHALU_EXAMPLE.map((g, i) => <li key={i}><span className="font-telugu">{g.combo}</span> — {g.sound}</li>)}</ul></details>
        </Card>
      )}

      {/* vocabulary + sentence starters */}
      <Card>
        <h2 className="font-bold">Basic vocabulary & sentences</h2>
        <p className="mt-1 text-sm text-slate-600">Every Telugu word shows: script · meaning · transliteration · pronunciation · audio · example sentence. Reading, writing & dictation practice available. Vocabulary games in <a href="/games" className="text-brand-700 underline">Games</a>.</p>
      </Card>
    </div>
  );
}

function LetterCard({ letter, sound, translit, sub, lang }: { letter: string; sound: string; translit: string; sub?: string; lang: string }) {
  return (
    <div className="rounded-xl border border-slate-200 p-2 text-center">
      <p className={`text-3xl font-bold ${lang === "te" ? "font-telugu" : ""}`}>{letter}</p>
      <p className="text-xs text-slate-500">{sound}</p>
      <p className="text-xs text-slate-400">{translit}</p>
      {sub && <p className="mt-0.5 text-[10px] text-slate-400 font-telugu">{sub}</p>}
      <SpeakButton text={letter.replace(/ = .*/, "").split(" ").pop() ?? letter} lang={lang} label="" />
    </div>
  );
}

function ReadingWriting() {
  return (
    <div className="space-y-3">
      <Card><p className="font-semibold">Reading practice</p><p className="mt-1 text-sm text-slate-600">Read simple texts, then check understanding. Telugu reading has zero-knowledge start; English reading builds phonics → fluency → comprehension.</p></Card>
      <Card><p className="font-semibold">Writing practice</p><p className="mt-1 text-sm text-slate-600">Letter writing, spelling, dictation, sentence construction, paragraph & essay writing. Type or upload handwritten answers for AI estimate feedback in <a href="/answer-trainer" className="text-brand-700 underline">Answer-Writing Trainer</a>.</p></Card>
      <Card><p className="font-semibold">Memory & revision</p><p className="mt-1 text-sm text-slate-600">Flashcards, spaced repetition & games in <a href="/revision" className="text-brand-700 underline">Revision Centre</a>.</p></Card>
    </div>
  );
}
