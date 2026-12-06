"use client";

import { useState } from "react";
import { Card, Button, Badge } from "@/components/ui";
import { SpeakButton } from "@/components/SpeakButton";
import { useSettings } from "@/lib/settings";
import { TEACHER_MODES, type TeacherMode } from "@/lib/ai/teacher";
import type { Lang } from "@/lib/types";
import { sttAvailable, listenOnce } from "@/lib/speech";
import { SUBJECTS } from "@/lib/content";

interface Msg { role: "user" | "teacher"; text: string; citations?: { documentTitle?: string; chapter?: string; page?: string }[]; grounded?: boolean; uncertainty?: string; }

export default function TeacherPage() {
  const { settings, t } = useSettings();
  const [mode, setMode] = useState<TeacherMode>("simple");
  const [subject, setSubject] = useState("");
  const [lang, setLang] = useState<Lang>(settings.teachingLang);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [confusedCount, setConfusedCount] = useState(0);

  async function ask(text: string, stillConfused = false) {
    const msg = text.trim(); if (!msg) return;
    setMsgs((m) => [...m, { role: "user", text: msg }]); setInput(""); setBusy(true);
    try {
      const body: Record<string, unknown> = { message: msg, mode, lang, subject, stillConfused };
      if ((mode as string) === "check-answer") body.answerCheck = { studentAnswer: msg, marks: 2 };
      const res = await fetch("/api/teacher", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      setMsgs((m) => [...m, { role: "teacher", text: data.answer ?? data.error ?? t("errorGeneric"), citations: data.citations, grounded: data.groundedInOfficial, uncertainty: data.uncertainty }]);
    } catch { setMsgs((m) => [...m, { role: "teacher", text: t("errorGeneric") }]); } finally { setBusy(false); }
  }

  async function voice() { try { const text = await listenOnce(lang); setInput(text); } catch { /* */ } }

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">🧑‍🏫 {t("aiTeacher")}</h1><p className="mt-1 text-sm text-slate-600">"My Personal Teacher". Ask anything, any time. Simple language, no shame. Verified material first; honest when not sure.</p></header>

      <Card>
        <div className="flex flex-wrap gap-2">
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-lg border px-2 py-2 text-sm"><option value="">Any subject</option>{SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name.en}</option>)}</select>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="rounded-lg border px-2 py-2 text-sm" aria-label="Explanation language"><option value="en">English</option><option value="te">తెలుగు</option><option value="hi">हिन्दी</option><option value="ur">اردو</option></select>
        </div>
        <p className="mt-2 text-xs text-slate-500">Explanation language independent of interface language. Original terminology preserved.</p>
      </Card>

      <Card>
        <p className="mb-2 text-sm font-semibold">{t("teachFromZero")}…</p>
        <div className="flex flex-wrap gap-1.5">
          {TEACHER_MODES.map((m) => <button key={m.id} onClick={() => setMode(m.id)} className={`rounded-full px-3 py-1 text-xs font-medium ${mode === m.id ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}>{t(m.labelKey)}</button>)}
          <button onClick={() => setMode("check-answer" as TeacherMode)} className={`rounded-full px-3 py-1 text-xs font-medium ${mode === ("check-answer" as TeacherMode) ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}>{t("checkMyAnswer")}</button>
          <button onClick={() => setMode("memorise" as TeacherMode)} className={`rounded-full px-3 py-1 text-xs font-medium bg-slate-100 text-slate-700`}>{t("helpMemorise")}</button>
        </div>
      </Card>

      <div className="space-y-3">
        {msgs.length === 0 && <Card className="text-sm text-slate-500">Try: "Explain photosynthesis from zero", "Solve 2x + 3 = 7", "Explain this in Telugu", "Give me short notes on the French Revolution", or upload a page in <a href="/camera" className="underline">Camera &amp; Upload</a>.</Card>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-2xl bg-brand-600 p-3 text-sm text-white" : "max-w-[95%] rounded-2xl border border-slate-200 bg-white p-4 text-sm"}>
            {m.role === "teacher" ? <TeacherMsg m={m} lang={lang} /> : m.text}
          </div>
        ))}
        {busy && <Card><p className="text-sm text-slate-500">{t("loading")}</p></Card>}
      </div>

      <Card>
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} placeholder="Ask anything… (e.g. 'I still don't understand')" className="w-full rounded-xl border border-slate-300 p-3 text-sm" />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button onClick={() => ask(input)} disabled={busy}>Ask</Button>
          <Button variant="ghost" onClick={() => { setConfusedCount((c) => c + 1); ask(input || "Explain again differently", true); }}>{t("iDontUnderstand")}</Button>
          {sttAvailable() && <Button variant="ghost" onClick={voice}>🎤 Speak</Button>}
        </div>
        {confusedCount > 0 && <p className="mt-1 text-xs text-slate-500">When you say you don't understand, I switch to a different approach, not repeat myself.</p>}
      </Card>
      <p className="text-xs text-slate-500">{t("aiEstimateDisclaimer")}</p>
    </div>
  );
}

function TeacherMsg({ m, lang }: { m: Msg; lang: Lang }) {
  return (
    <div>
      <div className="mb-1 flex items-center gap-2"><Badge tone={m.grounded ? "green" : "amber"}>{m.grounded ? "From your materials" : "AI-generated"}</Badge><SpeakButton text={m.text} lang={lang} /></div>
      <div className="whitespace-pre-wrap">{m.text}</div>
      {m.uncertainty && <p className="mt-2 text-xs text-amber-700">⚠ {m.uncertainty}</p>}
      {m.citations && m.citations.length > 0 && <div className="mt-2 border-t pt-2 text-xs text-slate-500"><p className="font-semibold">Sources</p><ul className="list-disc pl-4">{m.citations.map((c, i) => <li key={i}>{c.documentTitle ?? "source"}{c.chapter ? ", " + c.chapter : ""}{c.page ? ", p." + c.page : ""}</li>)}</ul></div>}
    </div>
  );
}
