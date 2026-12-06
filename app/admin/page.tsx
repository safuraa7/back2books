"use client";

import { useEffect, useState } from "react";
import { Card, Button, Badge } from "@/components/ui";
import type { UploadedDocument, DocKind } from "@/lib/types";

const KINDS: DocKind[] = ["syllabus", "textbook", "workbook", "notebook", "previous-paper", "answer-key", "marking-scheme", "model-paper", "diagram", "other"];

export default function AdminPage() {
  const [docs, setDocs] = useState<UploadedDocument[]>([]);
  const [kind, setKind] = useState<DocKind>("textbook");
  const [academicYear, setAcademicYear] = useState("2025-2026");
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [paperYear, setPaperYear] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() { try { const r = await fetch("/api/documents"); const d = await r.json(); setDocs(d.documents ?? []); } catch { /* */ } }
  useEffect(() => { load(); }, []);

  async function upload(file: File) {
    setBusy(true); setMsg(null);
    try {
      const fd = new FormData(); fd.append("file", file); fd.append("kind", kind); fd.append("academicYear", academicYear); fd.append("subjectId", subject); fd.append("title", title || file.name); if (paperYear) fd.append("paperYear", paperYear); fd.append("language", "en");
      const res = await fetch("/api/documents", { method: "POST", body: fd }); const d = await res.json();
      if (!res.ok) { setMsg(d.error ?? "Upload failed"); return; }
      setMsg(`Processed. ${d.extractedChars ?? 0} characters extracted. ${d.note ?? ""} Review & verify before publishing.`); await load();
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  }

  async function patch(id: string, p: Partial<UploadedDocument>) { await fetch(`/api/documents/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }); await load(); }
  async function remove(id: string) { if (!confirm("Delete this document?")) return; await fetch(`/api/documents/${id}`, { method: "DELETE" }); await load(); }

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">Administrator &amp; Content Management</h1><p className="mt-1 text-sm text-slate-600">Upload official textbooks, syllabus, workbooks, notebooks, previous papers, answer keys, marking schemes. Add/edit content. Correct AI. Review extracted info. Manage academic years, languages, subjects, exam info. Content tagged per academic year + board; never mixed.</p></header>
      <Card className="text-xs text-amber-800 bg-amber-50 border-amber-200">Admin actions require an admin session (or <code>x-admin-key</code> = <code>ADMIN_SETUP_KEY</code>). Secrets stay server-side. Uploads validated; originals preserved; nothing executed.</Card>

      <Card><h2 className="font-semibold">Upload educational material</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Sel label="Kind" value={kind} onChange={(v) => setKind(v as DocKind)} options={KINDS} />
          <Field label="Academic year" value={academicYear} onChange={setAcademicYear} />
          <Field label="Subject id (optional)" value={subject} onChange={setSubject} />
          <Field label="Title" value={title} onChange={setTitle} />
          {(kind === "previous-paper" || kind === "model-paper") && <Field label="Paper year" value={paperYear} onChange={setPaperYear} />}
        </div>
        <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.doc,.docx" className="mt-3" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        {busy && <p className="mt-2 text-sm text-slate-500">Processing…</p>}
        {msg && <p className="mt-2 text-sm text-slate-600">{msg}</p>}
      </Card>

      <Card><h2 className="font-semibold">Content library ({docs.length})</h2>
        {docs.length === 0 ? <p className="mt-1 text-sm text-slate-500">Nothing uploaded. Add official materials to make them the source of truth.</p> : (
          <div className="mt-2 space-y-2">
            {docs.map((d) => (
              <div key={d.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{d.title}</span><span className="flex gap-1"><Badge>{d.kind}</Badge><Badge tone={d.status === "processed" ? "green" : "amber"}>{d.status}</Badge>{d.reviewedByAdmin ? <Badge tone="green">reviewed</Badge> : <Badge tone="amber">needs review</Badge>}</span></div>
                <p className="mt-1 text-xs text-slate-500">{d.academicYear} · {d.subjectId ?? "—"} · {d.originalName} · {(d.sizeBytes / 1024).toFixed(0)} KB{d.paperYear ? " · paper " + d.paperYear : ""}</p>
                {d.extractionNote && <p className="mt-1 text-xs text-amber-700">{d.extractionNote}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button variant="ghost" onClick={() => patch(d.id, { reviewedByAdmin: true, status: "processed" })}>Mark reviewed</Button>
                  <Button variant="ghost" onClick={() => patch(d.id, { status: "needs-review" })}>Needs review</Button>
                  <Button variant="danger" onClick={() => remove(d.id)}>Delete</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card><h2 className="font-semibold">Content structure</h2><p className="mt-1 text-sm text-slate-600">Academic Year → Board → Subject → Chapter → Topic → Lesson → Practice → Assessment → Revision. Manage chapters/lessons/questions/diagrams/videos/audio, correct AI content, manage academic years/languages/subjects &amp; exam info via <code>/api/content</code> (admin). Official content is never silently changed; AI-generated is marked.</p></Card>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) { return <label className="text-sm"><span className="block font-medium">{label}</span><input value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>; }
function Sel({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) { return <label className="text-sm"><span className="block font-medium">{label}</span><select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-lg border p-2">{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>; }
