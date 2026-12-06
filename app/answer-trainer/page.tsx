"use client";

import { useState } from "react";
import { Card, Button, Badge, ProgressBar } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import type { AnswerFeedback } from "@/lib/types";

const MARK_GUIDE = [
  { marks: 1, title: "One-mark answer", body: "A single word/short phrase or correct choice. Definition in one line. No extra." },
  { marks: 2, title: "Two-mark answer", body: "Short answer: definition + keyword, or 2 points, or 2-step working. Concise." },
  { marks: 4, title: "Short answer (4 marks)", body: "Intro + key points + example. Or numerical with steps + final answer + unit." },
  { marks: 8, title: "Long answer (8 marks)", body: "Full explanation, structure, keywords, diagram if relevant, examples, conclusion." },
];

const TYPES = ["definition", "difference", "explanation", "diagram", "mathematical", "letter", "paragraph", "essay"];

export default function AnswerTrainer() {
  const { t } = useSettings();
  const [question, setQuestion] = useState("");
  const [marks, setMarks] = useState(2);
  const [answer, setAnswer] = useState("");
  const [keywords, setKeywords] = useState("");
  const [official, setOfficial] = useState("");
  const [scheme, setScheme] = useState("");
  const [expectsDiagram, setExpectsDiagram] = useState(false);
  const [fb, setFb] = useState<AnswerFeedback | null>(null);
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true);
    try {
      const res = await fetch("/api/answer-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, studentAnswer: answer, marks, expectedKeywords: keywords.split(",").map((k) => k.trim()).filter(Boolean), officialAnswer: official || undefined, markingScheme: scheme || undefined, expectsDiagram }) });
      const d = await res.json(); setFb(d.feedback);
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">✍️ Board Examination Answer-Writing Trainer</h1><p className="mt-1 text-sm text-slate-600">Write answers by marks. Type or upload handwritten (Camera &amp; Upload → Check my answer). Official marking schemes used where available. <span className="font-semibold">AI feedback is an educational estimate, not an official examiner's evaluation.</span></p></header>

      <Card><h2 className="font-semibold">Answer structure by marks</h2><div className="mt-2 grid gap-2 sm:grid-cols-2">{MARK_GUIDE.map((m) => <div key={m.marks} className="rounded-xl border border-slate-200 p-3 text-sm"><p className="font-semibold">{m.title}</p><p className="mt-1 text-slate-600">{m.body}</p></div>)}</div><p className="mt-2 text-xs text-slate-500">Types: {TYPES.join(" · ")}. Letter formats & paragraph structures below.</p></Card>

      <Card>
        <label className="block text-sm font-semibold">Question</label><textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={2} className="mt-1 w-full rounded-xl border p-3 text-sm" placeholder="Paste the board question…" />
        <div className="mt-2 flex items-center gap-2"><label className="text-sm">Marks</label><input type="number" min={1} max={8} value={marks} onChange={(e) => setMarks(Number(e.target.value))} className="w-20 rounded-lg border px-2 py-1 text-sm" /><label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={expectsDiagram} onChange={(e) => setExpectsDiagram(e.target.checked)} /> Diagram expected</label></div>
        <label className="mt-3 block text-sm font-semibold">Your answer</label><textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={6} className="mt-1 w-full rounded-xl border p-3 text-sm" placeholder="Write your answer…" />
        <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold">Official info (optional, shown separately)</summary>
          <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Expected keywords (comma-separated)" className="mt-2 w-full rounded-lg border p-2 text-sm" />
          <textarea value={official} onChange={(e) => setOfficial(e.target.value)} placeholder="Official model answer (if known)" rows={2} className="mt-2 w-full rounded-lg border p-2 text-sm" />
          <textarea value={scheme} onChange={(e) => setScheme(e.target.value)} placeholder="Official marking scheme (if known)" rows={2} className="mt-2 w-full rounded-lg border p-2 text-sm" />
        </details>
        <div className="mt-3"><Button onClick={check} disabled={busy}>Check my answer</Button></div>
      </Card>

      {fb && (
        <Card>
          <h2 className="font-semibold">AI estimate feedback</h2>
          <p className="mt-1 text-xs text-amber-800">{fb.disclaimer}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2"><Metric label="Accuracy" v={fb.accuracy} /><Metric label="Completeness" v={fb.completeness} /><Metric label="Structure" v={fb.structureScore} /><Metric label="Grammar" v={fb.grammarScore} /></div>
          {fb.estimatedMarksRange && <p className="mt-3 text-sm">Estimated marks range: <span className="font-bold">{fb.estimatedMarksRange[0]}–{fb.estimatedMarksRange[1]}</span> / {fb.officialMarks}. <span className="text-xs text-slate-500">Estimate, not official.</span></p>}
          {fb.keywordsPresent.length > 0 && <p className="mt-2 text-sm"><span className="font-semibold">Keywords present:</span> {fb.keywordsPresent.join(", ")}</p>}
          {fb.keywordsMissing.length > 0 && <p className="mt-1 text-sm text-red-700"><span className="font-semibold">Possible missing keywords:</span> {fb.keywordsMissing.slice(0, 8).join(", ")}</p>}
          {fb.missingPoints.length > 0 && <div className="mt-2"><p className="text-sm font-semibold">Missing points</p><ul className="list-disc pl-5 text-sm">{fb.missingPoints.map((p, i) => <li key={i}>{p}</li>)}</ul></div>}
          {fb.suggestions.length > 0 && <div className="mt-2"><p className="text-sm font-semibold">Suggestions</p><ul className="list-disc pl-5 text-sm">{fb.suggestions.map((p, i) => <li key={i}>{p}</li>)}</ul></div>}
          {(official || scheme) && <div className="mt-3 border-t pt-2"><p className="text-sm font-semibold">Official (shown separately)</p>{official && <p className="text-sm text-slate-600">{official}</p>}{scheme && <p className="text-xs text-slate-500">Scheme: {scheme}</p>}</div>}
        </Card>
      )}

      <Card><h2 className="font-semibold">Weak answer vs improved answer</h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm"><p className="font-semibold text-red-800">Weak</p><p className="mt-1 text-slate-700">"Ohm's law says voltage and current."</p></div><div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm"><p className="font-semibold text-green-800">Improved</p><p className="mt-1 text-slate-700">"Ohm's law: at constant temperature, current through a conductor is proportional to voltage. V = IR. V=voltage, I=current, R=resistance."</p></div></div>
      </Card>

      <Card><h2 className="font-semibold">Letter writing formats</h2><p className="mt-1 text-sm text-slate-600">Formal letter: heading → date → receiver → subject → salutation → body → subscription → signature. Informal: friendly tone. Model answers in your uploaded materials. <span className="text-xs text-slate-500">{t("aiEstimateDisclaimer")}</span></p></Card>
    </div>
  );
}

function Metric({ label, v }: { label: string; v: number }) { return <div><div className="flex justify-between text-xs"><span>{label}</span><span>{v}%</span></div><ProgressBar value={v} /></div>; }
