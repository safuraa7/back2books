"use client";

import { useState } from "react";
import { Card, Button, Badge } from "@/components/ui";
import { TELUGU_VOWELS, TELUGU_CONSONANTS } from "@/lib/content";
import { solveMath } from "@/lib/math";
import { track, markStudyDay } from "@/lib/progress";

export default function GamesPage() {
  return (
    <div className="space-y-6">
      <header><h1 className="text-2xl font-bold">🎮 Learning Games</h1><p className="mt-1 text-sm text-slate-600">Fun revision. Points, achievements & streaks. No excessive competition or punishment. No shame for mistakes.</p></header>
      <section><h2 className="mb-2 font-bold">Mathematics</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MathChallenge /><MatchGame title="Formula matching" pairs={FORMULAS} /><FindMistake /><NumberPuzzle />
      </div></section>
      <section><h2 className="mb-2 font-bold">Language</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <TeluguRecognition /><MatchGame title="Vocabulary matching" pairs={VOCAB} /><GrammarCorrection />
      </div></section>
      <section><h2 className="mb-2 font-bold">Science</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MatchGame title="Match chemical symbols" pairs={CHEM_SYMBOLS} /><MatchGame title="Match formulas" pairs={SCI_FORMULAS} /><MatchGame title="Label the human body" pairs={BODY} />
      </div></section>
      <section><h2 className="mb-2 font-bold">Social Studies</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MatchGame title="Match dates & events" pairs={DATES} /><MatchGame title="Match concepts & definitions" pairs={CONCEPTS} /><MatchGame title="Identify personalities" pairs={PERSONS} />
      </div></section>
    </div>
  );
}

function useScore() { const [score, setScore] = useState(0); return { score, award: (n = 1) => { setScore((s) => s + n); track("game", { value: n }); markStudyDay(); } }; }

function MathChallenge() {
  const { score, award } = useScore(); const [a, setA] = useState(3); const [b, setB] = useState(4); const [mode, setMode] = useState<"add" | "mul">("add"); const [ans, setAns] = useState(""); const [msg, setMsg] = useState("");
  const correct = mode === "add" ? a + b : a * b;
  function check() { if (Number(ans) === correct) { award(1); setMsg("✓ Correct!"); } else setMsg("Try again — no penalty."); setAns(""); next(); }
  function next() { setA(1 + Math.floor(Math.random() * 9)); setB(1 + Math.floor(Math.random() * 9)); }
  return <Card><div className="flex justify-between"><p className="font-semibold">{mode === "add" ? "Addition" : "Multiplication"} challenge</p><Badge tone="green">★ {score}</Badge></div>
    <div className="mt-2 flex gap-1"><button onClick={() => setMode("add")} className="text-xs rounded border px-2 py-1">add</button><button onClick={() => setMode("mul")} className="text-xs rounded border px-2 py-1">multiply</button></div>
    <p className="mt-3 text-2xl">{a} {mode === "add" ? "+" : "×"} {b} = ?</p><input value={ans} onChange={(e) => setAns(e.target.value)} onKeyDown={(e) => e.key === "Enter" && check()} className="mt-2 w-24 rounded-lg border p-2" /><div className="mt-2"><Button onClick={check}>Check</Button></div><p className="mt-1 text-xs text-slate-500">{msg}</p></Card>;
}

function FindMistake() {
  const { score, award } = useScore(); const items = ["2 + 2 = 5", "10 − 3 = 7", "4 × 5 = 20", "12 ÷ 4 = 4"]; const [i, setI] = useState(0); const [msg, setMsg] = useState("");
  const wrong = items[i % items.length]; const isWrong = (() => { try { const [l, r] = wrong.split("="); return Math.abs(solveMath(l.trim()).result as number - Number(r.trim())) > 1e-6; } catch { return false; } })();
  return <Card><div className="flex justify-between"><p className="font-semibold">Find the mistake</p><Badge tone="green">★ {score}</Badge></div><p className="mt-3 text-xl font-mono">{wrong}</p>
    <div className="mt-2 flex gap-2"><Button onClick={() => { if (isWrong) { award(1); setMsg("✓ You spotted it!"); } else setMsg("This one is actually correct."); setI((x) => x + 1); }}>This has a mistake</Button><Button variant="ghost" onClick={() => { if (!isWrong) { award(1); setMsg("✓ Correct — no mistake!"); } else setMsg("There IS a mistake."); setI((x) => x + 1); }}>No mistake</Button></div><p className="mt-1 text-xs text-slate-500">{msg}</p></Card>;
}

function NumberPuzzle() {
  const [n, setN] = useState(1); const [ans, setAns] = useState(""); const [msg, setMsg] = useState("");
  return <Card><p className="font-semibold">Number puzzle</p><p className="mt-2 text-sm text-slate-600">What comes next?</p><p className="mt-1 text-xl font-mono">{n}, {n + 1}, {n + 2}, {n + 3}, ?</p>
    <div className="mt-2 flex gap-2"><input value={ans} onChange={(e) => setAns(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setMsg(Number(ans) === n + 4 ? "✓ Correct!" : "Not yet — look at the pattern."); if (Number(ans) === n + 4) { setN((x) => x + 1); setAns(""); } } }} className="w-24 rounded-lg border p-2" inputMode="numeric" aria-label="Next number" /><Button variant="ghost" onClick={() => { setMsg(Number(ans) === n + 4 ? "✓ Correct!" : "Not yet — look at the pattern."); if (Number(ans) === n + 4) { setN((x) => x + 1); setAns(""); } }}>Check</Button></div>
    <p className="mt-1 text-xs text-slate-500">{msg}</p><Button variant="ghost" className="mt-2" onClick={() => { setN((x) => x + 1); setAns(""); setMsg(""); }}>Next puzzle</Button></Card>;
}

function MatchGame({ title, pairs }: { title: string; pairs: [string, string][] }) {
  const { score, award } = useScore(); const [i, setI] = useState(0); const [msg, setMsg] = useState("");
  const [left, right] = pairs[i % pairs.length];
  const raw = [right, pairs[(i + 1) % pairs.length][1], pairs[(i + 2) % pairs.length][1]];
  const shift = i % 3;
  const options = [...raw.slice(shift), ...raw.slice(0, shift)];
  return <Card><div className="flex justify-between"><p className="font-semibold">{title}</p><Badge tone="green">★ {score}</Badge></div><p className="mt-3 text-lg">{left}</p>
    <div className="mt-2 space-y-1">{options.map((o, k) => <button key={`${o}-${k}`} className="block w-full rounded-lg border p-2 text-left text-sm hover:bg-slate-50" onClick={() => { const ok = o === right; if (ok) award(1); setMsg(ok ? "✓ Correct" : `Not quite. Answer: ${right}`); setI((x) => x + 1); }}>{o}</button>)}</div><p className="mt-1 text-xs text-slate-500">{msg}</p></Card>;
}

function TeluguRecognition() {
  const { score, award } = useScore(); const letters = [...TELUGU_VOWELS.map((v) => v.letter), ...TELUGU_CONSONANTS.map((c) => c.letter)]; const [i, setI] = useState(0); const [msg, setMsg] = useState("");
  const target = letters[i % letters.length];
  const shift = i % 3;
  const options = [target, letters[(i + 1) % letters.length], letters[(i + 2) % letters.length]];
  const ordered = [...options.slice(shift), ...options.slice(0, shift)];
  return <Card><div className="flex justify-between"><p className="font-semibold font-telugu">తెలుగు letter recognition</p><Badge tone="green">★ {score}</Badge></div><p className="mt-3 text-4xl font-telugu">{target}</p><p className="text-xs text-slate-500">Tap the same letter</p>
    <div className="mt-2 flex gap-2">{ordered.map((o, k) => <button key={k} className="rounded-lg border p-2 text-2xl font-telugu hover:bg-slate-50" onClick={() => { const ok = o === target; if (ok) award(1); setMsg(ok ? "✓ Correct!" : `That is ${o}. The matching letter is ${target}.`); setI((x) => x + 1); }}>{o}</button>)}</div><p className="mt-1 text-xs text-slate-500">{msg}</p></Card>;
}

function GrammarCorrection() {
  const items: [string, string][] = [["She go to school.", "She goes to school."], ["He are happy.", "He is happy."], ["They is here.", "They are here."]]; const [i, setI] = useState(0); const [show, setShow] = useState(false);
  const [wrong, right] = items[i % items.length];
  return <Card><p className="font-semibold">Grammar correction</p><p className="mt-2 text-lg">{wrong}</p>{show ? <p className="mt-1 text-sm text-green-700">Correct: {right}</p> : <Button variant="ghost" className="mt-2" onClick={() => setShow(true)}>Show correction</Button>}<Button variant="ghost" className="mt-2" onClick={() => { setI((x) => x + 1); setShow(false); }}>Next</Button></Card>;
}

const FORMULAS: [string, string][] = [["Area of circle", "πr²"], ["Pythagoras", "a² + b² = c²"], ["Ohm's law", "V = IR"], ["Speed", "distance / time"]];
const VOCAB: [string, string][] = [["అ", "a"], ["ఆ", "aa"], ["క", "ka"], ["గ", "ga"]];
const CHEM_SYMBOLS: [string, string][] = [["H", "Hydrogen"], ["O", "Oxygen"], ["Na", "Sodium"], ["Cl", "Chlorine"]];
const SCI_FORMULAS: [string, string][] = [["F", "ma"], ["E", "mc²"], ["P", "IV"], ["Density", "mass/volume"]];
const BODY: [string, string][] = [["Heart", "pumps blood"], ["Lungs", "gas exchange"], ["Brain", "controls body"], ["Kidney", "filters blood"]];
const DATES: [string, string][] = [["1947", "Indian Independence"], ["1950", "Constitution"], ["1857", "First War of Independence"]];
const CONCEPTS: [string, string][] = [["Democracy", "rule by people"], ["Constitution", "supreme law"], ["Globalisation", "world integration"]];
const PERSONS: [string, string][] = [["Gandhi", "Non-violence"], ["Nehru", "First PM"], ["Tagore", "National anthem"]];
