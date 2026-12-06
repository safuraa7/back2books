"use client";

import { useState } from "react";
import { Card, Button, Badge } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import { LANG_NAMES } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { loadProgress, updateProgress } from "@/lib/progress";

export default function SettingsPage() {
  const { settings, set, t } = useSettings();
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [consent, setConsent] = useState(false);
  const [accountMsg, setAccountMsg] = useState<string | null>(null); const [authed, setAuthed] = useState(false);

  async function register() {
    const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "register", name, email, password, consentGiven: consent }) });
    const d = await res.json(); setAccountMsg(d.error ?? "Account created."); if (!d.error) setAuthed(true);
  }
  async function login() {
    const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "login", email, password }) });
    const d = await res.json(); setAccountMsg(d.error ?? "Logged in."); if (!d.error) setAuthed(true);
  }
  async function logout() { await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) }); setAuthed(false); setAccountMsg("Logged out."); }
  async function exportData() { const r = await fetch("/api/auth?action=export"); const d = await r.json(); download("my-data.json", JSON.stringify(d, null, 2)); }
  async function deleteData() { if (!confirm("Delete ALL your data? This cannot be undone.")) return; await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete" }) }); localStorage.clear(); location.reload(); }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">{t("settings")}</h1>

      {/* language */}
      <Card><h2 className="font-semibold">{t("language")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <LangSel label={t("interfaceLanguage")} value={settings.interfaceLang} onChange={(l) => set({ interfaceLang: l })} />
          <LangSel label={t("teachingLanguage")} value={settings.teachingLang} onChange={(l) => set({ teachingLang: l })} />
          <LangSel label={t("studyLanguage")} value={settings.studyLang} onChange={(l) => set({ studyLang: l })} />
        </div>
        <p className="mt-2 text-xs text-slate-500">English · Telugu · Hindi · Urdu. Urdu renders right-to-left. Correct Unicode fonts. Original terminology preserved.</p>
      </Card>

      {/* study time */}
      <Card><label className="block text-sm font-semibold">{t("dailyMinutes")}</label><input type="number" min={30} max={600} value={settings.dailyMinutes} onChange={(e) => set({ dailyMinutes: Number(e.target.value) })} className="mt-1 w-32 rounded-lg border p-2 text-sm" /><p className="mt-1 text-xs text-slate-500">60-day plan caps at this; 120 default.</p>
        <label className="mt-3 block text-sm font-semibold">Exam date</label><input type="date" value={settings.examDate ?? ""} onChange={(e) => set({ examDate: e.target.value || undefined })} className="mt-1 rounded-lg border p-2 text-sm" />
      </Card>

      {/* accessibility */}
      <Card><h2 className="font-semibold">Accessibility</h2>
        <div className="mt-2 space-y-2 text-sm">
          <Toggle label="Large text" checked={settings.largeText} onChange={(v) => set({ largeText: v })} />
          <Toggle label="High contrast" checked={settings.highContrast} onChange={(v) => set({ highContrast: v })} />
          <Toggle label="Reduce motion" checked={settings.reduceMotion} onChange={(v) => set({ reduceMotion: v })} />
          <Toggle label="Dyslexia-friendly font" checked={settings.dyslexiaFont} onChange={(v) => set({ dyslexiaFont: v })} />
        </div>
      </Card>

      {/* accounts */}
      <Card><h2 className="font-semibold">Account (optional)</h2>
        <p className="mt-1 text-sm text-slate-600">Guest access always works — no personal info required. Optional free account saves progress, notes, schedules, quiz history, revision history & uploaded documents. Secure auth (hashed passwords, httpOnly sessions).</p>
        <div className="mt-3 space-y-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="w-full rounded-lg border p-2 text-sm" />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" className="w-full rounded-lg border p-2 text-sm" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ chars)" type="password" className="w-full rounded-lg border p-2 text-sm" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I consent to securely storing my data so progress can be saved. I can export/delete anytime. <span className="text-xs text-slate-500">(age-appropriate; no data sold)</span></label>
          <div className="flex flex-wrap gap-2"><Button onClick={register}>Create account</Button><Button variant="ghost" onClick={login}>Log in</Button>{authed && <Button variant="ghost" onClick={logout}>Log out</Button>}</div>
          {accountMsg && <p className="text-sm text-slate-600">{accountMsg}</p>}
        </div>
      </Card>

      {/* privacy / data */}
      <Card><h2 className="font-semibold">Privacy & data</h2>
        <p className="mt-1 text-sm text-slate-600">{t("privacyNote")} Appropriate consent & deletion controls. Nothing sold.</p>
        <div className="mt-2 flex flex-wrap gap-2"><Button variant="ghost" onClick={exportData}>Export my data</Button><Button variant="danger" onClick={deleteData}>Delete my data</Button><Button variant="ghost" onClick={async () => { const { pushProgress } = await import("@/lib/progress"); const r = await pushProgress(); setAccountMsg(r.message); }}>Sync progress</Button></div>
      </Card>
    </div>
  );
}

function LangSel({ label, value, onChange }: { label: string; value: Lang; onChange: (l: Lang) => void }) {
  return <label className="text-sm"><span className="block font-medium">{label}</span><select value={value} onChange={(e) => onChange(e.target.value as Lang)} className="mt-1 w-full rounded-lg border p-2">{(Object.keys(LANG_NAMES) as Lang[]).map((l) => <option key={l} value={l}>{LANG_NAMES[l].native}</option>)}</select></label>;
}
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) { return <label className="flex items-center gap-2"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}</label>; }
function download(name: string, text: string) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name; a.click(); }
