"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Button } from "@/components/ui";
import { SUBJECTS } from "@/lib/content";
import { allChapters } from "@/lib/courses";
import { updateProgress, track } from "@/lib/progress";
import { generatePlan } from "@/lib/planner";
import type { DiagnosticResult, Lang, SubjectCode, StudentProfile } from "@/lib/types";
import { useSettings } from "@/lib/settings";

const FOUNDATION_DIAGNOSTIC = {
  maths: [
    { id: "m1", text: "What is 7 + 8?", answer: "15", topic: "addition" },
    { id: "m2", text: "What is 12 − 5?", answer: "7", topic: "subtraction" },
    { id: "m3", text: "What is 6 × 7?", answer: "42", topic: "multiplication" },
    { id: "m4", text: "What is 20 ÷ 4?", answer: "5", topic: "division" },
  ],
  english: [
    { id: "e1", text: "Correct: She go to school.", answer: "She goes to school", topic: "grammar" },
    { id: "e2", text: "Identify noun in 'The cat sleeps'.", answer: "cat", topic: "noun" },
  ],
  telugu: [{ id: "t1", text: "First Telugu vowel letter?", answer: "అ", topic: "alphabet" }],
};

export default function Onboarding() {
  const router = useRouter(); const { set, t } = useSettings();
  const [step, setStep] = useState(0);
  const [exam, setExam] = useState("Telangana SSC Class 10");
  const [days, setDays] = useState(60);
  const [examDate, setExamDate] = useState("");
  const [subjects, setSubjects] = useState<SubjectCode[]>(["maths", "telugu", "english", "physical-science", "biological-science", "social-studies"]);
  const [bestLang, setBestLang] = useState<Lang>("en");
  const [dailyMinutes, setDailyMinutes] = useState(120);
  const [difficult, setDifficult] = useState<SubjectCode[]>([]);
  const [studied, setStudied] = useState("");
  const [diag, setDiag] = useState<Record<string, string>>({});

  function finish(withDiagnostic: boolean) {
    const diagnostics = withDiagnostic ? computeDiagnostics(diag) : [];
    const levels: Partial<Record<SubjectCode, number>> = {};
    for (const d of diagnostics) { if (["maths", "english", "telugu"].includes(d.subjectId)) levels[d.subjectId as SubjectCode] = d.score; }
    const profile: StudentProfile = {
      id: "guest-" + Date.now(), exam, daysRemaining: days, examDate: examDate || undefined, subjects, bestLanguage: bestLang,
      interfaceLang: bestLang, teachingLang: bestLang, studyLang: bestLang, dailyMinutes, difficultSubjects: difficult,
      studiedChapters: studied.split(",").map((s) => s.trim()).filter(Boolean), diagnostics, levels, consentGiven: true, isGuest: true, createdAt: new Date().toISOString(),
    };
    const plan = generatePlan({ profile, chapters: allChapters(), totalDays: 60, examDate: examDate || undefined });
    updateProgress((s) => ({ ...s, profile, diagnostics, plan }));
    set({ dailyMinutes, examDate: examDate || undefined });
    track("onboarding", { value: days });
    router.push("/my-60-day");
  }

  const totalDiag = Object.values(FOUNDATION_DIAGNOSTIC).flat().length;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header><h1 className="text-2xl font-bold">{t("startOnboarding")}</h1><p className="mt-1 text-sm text-slate-600">Takes a few minutes. We collect only what's needed. <span className="font-semibold">You can skip and explore as a guest.</span></p></header>
      <div className="flex gap-1">{[0, 1, 2, 3].map((s) => <div key={s} className={`h-1.5 flex-1 rounded ${step >= s ? "bg-brand-600" : "bg-slate-200"}`} />)}</div>

      {step === 0 && (
        <Card className="space-y-3">
          <Field label="Which examination are you preparing for?"><input value={exam} onChange={(e) => setExam(e.target.value)} className="w-full rounded-lg border p-2 text-sm" /></Field>
          <Field label="How many days remain?"><input type="number" min={1} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-32 rounded-lg border p-2 text-sm" /></Field>
          <Field label="Exam date (optional)"><input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="rounded-lg border p-2 text-sm" /></Field>
          <Field label="Which subjects are you studying?"><div className="flex flex-wrap gap-1">{SUBJECTS.map((s) => <label key={s.id} className="flex items-center gap-1 rounded-lg border px-2 py-1 text-sm"><input type="checkbox" checked={subjects.includes(s.id)} onChange={(e) => setSubjects((p) => e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id))} />{s.name.en}</label>)}</div></Field>
        </Card>
      )}

      {step === 1 && (
        <Card className="space-y-3">
          <Field label="Which language do you understand best?"><select value={bestLang} onChange={(e) => setBestLang(e.target.value as Lang)} className="rounded-lg border p-2 text-sm"><option value="en">English</option><option value="te">తెలుగు</option><option value="hi">हिन्दी</option><option value="ur">اردو</option></select></Field>
          <Field label="How much time can you study daily? (minutes)"><input type="number" min={30} max={600} value={dailyMinutes} onChange={(e) => setDailyMinutes(Number(e.target.value))} className="w-32 rounded-lg border p-2 text-sm" /></Field>
          <p className="text-xs text-slate-500">60-day programme uses ~120 minutes/day.</p>
          <Field label="Which subjects do you find difficult?"><div className="flex flex-wrap gap-1">{SUBJECTS.map((s) => <label key={s.id} className="flex items-center gap-1 rounded-lg border px-2 py-1 text-sm"><input type="checkbox" checked={difficult.includes(s.id)} onChange={(e) => setDifficult((p) => e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id))} />{s.name.en}</label>)}</div></Field>
          <Field label="Which chapters have you already studied? (names, comma-separated)"><input value={studied} onChange={(e) => setStudied(e.target.value)} className="w-full rounded-lg border p-2 text-sm" /></Field>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <p className="font-semibold">Short diagnostic test</p><p className="mt-1 text-sm text-slate-600">Answer what you can; leave blanks if unsure. No shame. Assesses basic maths, English, Telugu literacy &amp; general knowledge.</p>
          <div className="mt-3 space-y-3">
            {Object.entries(FOUNDATION_DIAGNOSTIC).map(([subj, items]) => (
              <div key={subj}><p className="text-sm font-semibold capitalize">{subj}</p>{items.map((q) => <div key={q.id} className="mt-1"><label className="text-sm">{q.text}</label><input value={diag[q.id] ?? ""} onChange={(e) => setDiag((d) => ({ ...d, [q.id]: e.target.value }))} className="mt-1 w-full rounded-lg border p-2 text-sm" placeholder="Your answer" /></div>)}</div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">{totalDiag} questions.</p>
        </Card>
      )}

      {step === 3 && <Card className="text-center"><p className="font-semibold">Ready!</p><p className="mt-1 text-sm text-slate-600">We'll create your individual learning profile &amp; 60-day plan. We won't assume full mastery or promise a score.</p></Card>}

      <div className="flex justify-between">
        <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>← Back</Button>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => finish(false)}>{t("skipOnboarding")}</Button>
          {step < 3 ? <Button onClick={() => setStep((s) => s + 1)}>Next →</Button> : <Button variant="accent" onClick={() => finish(true)}>Create my plan</Button>}
        </div>
      </div>
      <button className="text-sm text-slate-500 underline" onClick={() => finish(false)}>Skip onboarding &amp; explore as guest</button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <div><label className="block text-sm font-semibold">{label}</label><div className="mt-1">{children}</div></div>; }

function computeDiagnostics(diag: Record<string, string>): DiagnosticResult[] {
  const norm = (s: string) => s.toLowerCase().trim();
  const result: DiagnosticResult[] = [];
  for (const [subj, items] of Object.entries(FOUNDATION_DIAGNOSTIC)) {
    let correct = 0; const weak: string[] = [];
    for (const q of items) { const given = norm(diag[q.id] ?? ""); const ok = given.length > 0 && (given === norm(q.answer) || norm(q.answer).includes(given) || given.includes(norm(q.answer))); if (ok) correct++; else weak.push(q.topic); }
    result.push({ subjectId: (subj === "maths" ? "maths" : subj === "english" ? "english" : subj === "telugu" ? "telugu" : subj) as DiagnosticResult["subjectId"], score: Math.round(correct / items.length * 100), total: items.length, correct, weakTopics: weak, takenAt: new Date().toISOString() });
  }
  return result;
}
