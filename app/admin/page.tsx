"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Card, Button, Badge, ProgressBar } from "@/components/ui";
import { SUBJECTS } from "@/lib/content";
import type { DocKind, DocStatus } from "@/lib/types";

const KINDS: DocKind[] = ["textbook", "syllabus", "workbook", "notebook", "previous-paper", "answer-key", "marking-scheme", "model-paper", "diagram", "other"];
const LANGUAGES = [
  { id: "en", label: "English" }, { id: "te", label: "తెలుగు (Telugu)" },
  { id: "hi", label: "हिन्दी (Hindi)" }, { id: "ur", label: "اردو (Urdu)" },
];

interface DocMeta {
  id: string; title: string; kind: DocKind; academicYear: string; subjectId?: string; chapter?: string;
  language: string; originalName: string; mimeType: string; sizeBytes: number; status: DocStatus;
  extractionNote?: string; paperYear?: string; examName?: string; createdAt: string; updatedAt: string;
  reviewedByAdmin?: boolean; chunkCount: number; hasFile: boolean;
}

interface SetupStatus {
  hasAdmin: boolean; adminCount: number; setupAvailable: boolean; requiresKey: boolean; keyConfigured: boolean; localBootstrap: boolean;
}

interface Me { authenticated: boolean; isAdmin: boolean; user: { id: string; name: string; email?: string; role: string } | null }

export default function AdminPage() {
  const [setup, setSetup] = useState<SetupStatus | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshAuth = useCallback(async () => {
    const [s, m] = await Promise.all([
      fetch("/api/admin/setup", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
      fetch("/api/auth?action=me", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
    ]);
    if (s) setSetup(s);
    if (m) setMe(m);
    setChecking(false);
  }, []);

  useEffect(() => { void refreshAuth(); }, [refreshAuth]);

  if (checking) return <Card><p className="text-sm text-slate-500">Checking administrator session…</p></Card>;

  if (!me?.isAdmin) {
    return (
      <AdminGate
        setup={setup}
        error={authError}
        onError={setAuthError}
        onDone={async () => { setAuthError(null); await refreshAuth(); }}
      />
    );
  }

  return <AdminConsole user={me.user!} onLogout={async () => {
    await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
    setMe({ authenticated: false, isAdmin: false, user: null });
  }} />;
}

/* ------------------------------------------------------------------ */
/* Sign-in / first-admin setup                                         */
/* ------------------------------------------------------------------ */

function AdminGate({ setup, error, onError, onDone }: { setup: SetupStatus | null; error: string | null; onError: (e: string | null) => void; onDone: () => Promise<void> }) {
  const needsSetup = !!setup && !setup.hasAdmin;
  const [tab, setTab] = useState<"login" | "setup">(needsSetup ? "setup" : "login");
  useEffect(() => { if (needsSetup) setTab("setup"); }, [needsSetup]);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <header className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-2xl text-white">🔐</div>
        <h1 className="mt-3 text-2xl font-bold">Administrator access</h1>
        <p className="mt-1 text-sm text-slate-600">Only signed-in administrators can upload, replace or delete official learning material.</p>
      </header>

      <Card>
        {setup?.hasAdmin ? (
          <div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            An administrator account already exists. Sign in with its email and password.
          </div>
        ) : (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-semibold">First-time setup</p>
            <p className="mt-1">This page creates the first administrator exactly once. After that, the setup route is permanently disabled.</p>
          </div>
        )}

        <div className="flex gap-2">
          <Tab active={tab === "login"} onClick={() => setTab("login")}>Sign in</Tab>
          {needsSetup && <Tab active={tab === "setup"} onClick={() => setTab("setup")}>Create first admin</Tab>}
        </div>

        <div className="mt-4">
          {tab === "login" ? <LoginForm onError={onError} onDone={onDone} /> : <SetupForm setup={setup} onError={onError} onDone={onDone} />}
        </div>

        {error && <Alert tone="error">{error}</Alert>}
      </Card>

      <p className="text-center text-xs text-slate-500">
        <Link href="/" className="underline">← Back to the learning app</Link> · Secrets are verified on the server and never sent to the browser.
      </p>
    </div>
  );
}

function LoginForm({ onError, onDone }: { onError: (e: string | null) => void; onDone: () => Promise<void> }) {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); onError(null);
    if (!email || !password) { onError("Enter your admin email and password."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "admin-login", email, password }) });
      const d = await res.json();
      if (!res.ok) { onError(d.error ?? "Sign-in failed."); return; }
      await onDone();
    } catch { onError("Network error. Is the server running?"); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Administrator email" type="email" value={email} onChange={setEmail} autoComplete="username" />
      <Field label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
      <Button type="submit" disabled={busy} className="w-full">{busy ? "Signing in…" : "Sign in as administrator"}</Button>
    </form>
  );
}

function SetupForm({ setup, onError, onDone }: { setup: SetupStatus | null; onError: (e: string | null) => void; onDone: () => Promise<void> }) {
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState("");
  const [setupKey, setSetupKey] = useState(""); const [busy, setBusy] = useState(false);

  if (setup && !setup.setupAvailable) {
    return (
      <div className="space-y-3 text-sm">
        <Alert tone="warning">
          First-admin setup is locked because <code>ADMIN_SETUP_KEY</code> is not configured on this server.
        </Alert>
        <p className="text-slate-600">Add the variable in your hosting dashboard (Vercel → Project → Settings → Environment Variables) and redeploy:</p>
        <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">ADMIN_SETUP_KEY=choose-a-long-random-secret{"\n"}DATABASE_URL=postgres://…{"\n"}BLOB_READ_WRITE_TOKEN=vercel_blob_rw_…</pre>
        <p className="text-slate-500">Then reload this page. The key is only used once to create the first admin; it is never stored in the browser.</p>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); onError(null);
    if (!name.trim()) { onError("Enter the administrator name."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { onError("Enter a valid email."); return; }
    if (password.length < 10) { onError("Use a password of at least 10 characters."); return; }
    if (password !== confirm) { onError("Passwords do not match."); return; }
    if (setup?.keyConfigured && !setupKey) { onError("Enter the ADMIN_SETUP_KEY from your server environment."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, setupKey }),
      });
      const d = await res.json();
      if (!res.ok) { onError(d.error ?? "Could not create administrator."); return; }
      await onDone();
    } catch { onError("Network error. Is the server running?"); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {setup?.localBootstrap && <Alert tone="info">Local development mode: no setup key is required on localhost. In production, <code>ADMIN_SETUP_KEY</code> is mandatory.</Alert>}
      <Field label="Your name" value={name} onChange={setName} autoComplete="name" />
      <Field label="Admin email" type="email" value={email} onChange={setEmail} autoComplete="username" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Password (10+ characters)" type="password" value={password} onChange={setPassword} autoComplete="new-password" />
        <Field label="Confirm password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      </div>
      {setup?.keyConfigured && <Field label="ADMIN_SETUP_KEY (from server environment)" type="password" value={setupKey} onChange={setSetupKey} autoComplete="off" />}
      <Button type="submit" disabled={busy} className="w-full">{busy ? "Creating administrator…" : "Create administrator & sign in"}</Button>
      <p className="text-xs text-slate-500">Passwords are hashed with scrypt. The session cookie is httpOnly; the setup key is compared on the server only.</p>
    </form>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}>{children}</button>;
}

/* ------------------------------------------------------------------ */
/* Admin console                                                       */
/* ------------------------------------------------------------------ */

function AdminConsole({ user, onLogout }: { user: { name: string; email?: string }; onLogout: () => Promise<void> }) {
  const [docs, setDocs] = useState<DocMeta[]>([]);
  const [durable, setDurable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);
  const [query, setQuery] = useState("");
  const [filterKind, setFilterKind] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/documents", { cache: "no-store" });
      const d = await res.json();
      setDocs(Array.isArray(d.documents) ? d.documents : []);
      setDurable(!!d.storage?.durable);
    } catch { setNotice({ tone: "error", text: "Could not load the document library." }); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => docs.filter((d) => {
    const q = query.trim().toLowerCase();
    const matchesQ = !q || [d.title, d.originalName, d.subjectId, d.chapter, d.academicYear, d.kind].filter(Boolean).join(" ").toLowerCase().includes(q);
    return matchesQ && (filterKind === "all" || d.kind === filterKind) && (filterStatus === "all" || d.status === filterStatus);
  }), [docs, query, filterKind, filterStatus]);

  const processed = docs.filter((d) => d.status === "processed").length;
  const review = docs.filter((d) => d.status === "needs-review").length;
  const chunks = docs.reduce((a, d) => a + (d.chunkCount || 0), 0);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Back2Books · Admin</p>
          <h1 className="mt-0.5 text-2xl font-bold">Content &amp; AI knowledge base</h1>
          <p className="mt-1 text-sm text-slate-600">Signed in as <span className="font-medium text-slate-800">{user.name}</span>{user.email ? ` (${user.email})` : ""}. Uploads become searchable for the AI Personal Teacher.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/"><Button variant="ghost">View app</Button></Link>
          <Button variant="danger" onClick={() => void onLogout()}>Sign out</Button>
        </div>
      </header>

      {!durable && (
        <Alert tone="warning">
          <strong>Durable storage is not configured.</strong> Files are being saved to this server&apos;s local disk, which is temporary on Vercel. Add <code>BLOB_READ_WRITE_TOKEN</code> (files) and <code>DATABASE_URL</code> (metadata) to survive redeploys.
        </Alert>
      )}

      {notice && <Alert tone={notice.tone === "error" ? "error" : notice.tone === "success" ? "success" : "info"} onClose={() => setNotice(null)}>{notice.text}</Alert>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Documents" value={docs.length} hint="official + reference material" />
        <Stat label="Indexed" value={processed} hint="searchable by the AI" tone="green" />
        <Stat label="Needs review" value={review} hint="text could not be extracted" tone="amber" />
        <Stat label="Knowledge chunks" value={chunks} hint="retrieval units with embeddings" tone="blue" />
      </div>

      <UploadPanel
        onUploaded={(text) => { setNotice({ tone: "success", text }); void load(); }}
        onError={(text) => setNotice({ tone: "error", text })}
        onAuthExpired={() => setNotice({ tone: "error", text: "Your admin session expired. Sign in again." })}
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Document library</h2>
          <span className="text-xs text-slate-500">{filtered.length} of {docs.length}</span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_170px_170px]">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, subject, chapter, year…" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" aria-label="Search documents" />
          <select value={filterKind} onChange={(e) => setFilterKind(e.target.value)} className="rounded-lg border border-slate-300 px-2 py-2 text-sm" aria-label="Filter by kind">
            <option value="all">All kinds</option>{KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-lg border border-slate-300 px-2 py-2 text-sm" aria-label="Filter by status">
            <option value="all">All statuses</option><option value="processed">Processed</option><option value="needs-review">Needs review</option><option value="failed">Failed</option>
          </select>
        </div>

        {loading ? <p className="mt-4 text-sm text-slate-500">Loading library…</p> : filtered.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <p className="text-3xl" aria-hidden>📚</p>
            <p className="mt-2 font-semibold">{docs.length === 0 ? "No documents yet" : "No documents match your filters"}</p>
            <p className="mt-1 text-sm text-slate-500">{docs.length === 0 ? "Upload the official Telangana SSC syllabus, textbooks or previous papers above. They will immediately become the AI teacher's source of truth." : "Try clearing the search or filters."}</p>
          </div>
        ) : (
          <div className="mt-3 space-y-2">{filtered.map((d) => <DocRow key={d.id} doc={d} onChanged={(msg, err) => { if (err) setNotice({ tone: "error", text: err }); else { setNotice({ tone: "success", text: msg }); void load(); } }} />)}</div>
        )}
      </Card>

      <Card className="bg-slate-50">
        <h2 className="font-semibold">How the knowledge base works</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
          <li>The original file is stored durably (disk, or Vercel Blob when configured) and never executed.</li>
          <li>Text is extracted from PDFs, images (OCR) and plain-text formats, then split into page-aware chunks.</li>
          <li>Each chunk gets a deterministic embedding and keyword index for hybrid retrieval.</li>
          <li>The AI teacher answers only from retrieved chunks and cites the document, chapter and page. If nothing matches, it says so instead of guessing.</li>
        </ol>
        <p className="mt-2 text-xs text-slate-500">Official vs starter/AI content stays clearly labelled. Nothing is guaranteed for the exam.</p>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */

function UploadPanel({ onUploaded, onError, onAuthExpired }: { onUploaded: (msg: string) => void; onError: (msg: string) => void; onAuthExpired: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<DocKind>("textbook");
  const [academicYear, setAcademicYear] = useState("2025-2026");
  const [subjectId, setSubjectId] = useState("");
  const [chapter, setChapter] = useState("");
  const [language, setLanguage] = useState("en");
  const [title, setTitle] = useState("");
  const [paperYear, setPaperYear] = useState("");
  const [examName, setExamName] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isPaper = kind === "previous-paper" || kind === "model-paper";

  const previewUrl = useMemo(() => (file && (file.type.startsWith("image/") || file.type === "application/pdf") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  function pick(f: File | null | undefined) {
    setLocalError(null);
    if (!f) return;
    if (f.size > 25 * 1024 * 1024) { setLocalError("File is larger than 25 MB. Compress it or split the PDF."); return; }
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 120));
  }

  function upload() {
    if (!file) { setLocalError("Choose a file first."); return; }
    setLocalError(null); setBusy(true); setProgress(0);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    fd.append("academicYear", academicYear);
    if (subjectId) fd.append("subjectId", subjectId);
    if (chapter) fd.append("chapter", chapter);
    fd.append("language", language);
    fd.append("title", title || file.name);
    if (paperYear) fd.append("paperYear", paperYear);
    if (examName) fd.append("examName", examName);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 92)); };
    xhr.onload = () => {
      setBusy(false);
      let d: { message?: string; error?: string; note?: string } = {};
      try { d = JSON.parse(xhr.responseText); } catch { /* non-JSON */ }
      if (xhr.status === 401) { onAuthExpired(); setProgress(0); return; }
      if (xhr.status >= 200 && xhr.status < 300) {
        setProgress(100);
        onUploaded(d.message ?? "Upload complete.");
        setFile(null); setTitle(""); setChapter(""); setPaperYear(""); setExamName("");
        if (inputRef.current) inputRef.current.value = "";
        setTimeout(() => setProgress(0), 1200);
      } else {
        setProgress(0);
        onError(d.error ?? `Upload failed (HTTP ${xhr.status}).`);
      }
    };
    xhr.onerror = () => { setBusy(false); setProgress(0); onError("Network error while uploading. Check the server and try again."); };
    xhr.send(fd);
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">Upload official material</h2>
          <p className="mt-1 text-sm text-slate-600">PDF, image (OCR), TXT, MD or CSV · max 25 MB. Stored persistently and indexed for the AI teacher.</p>
        </div>
        <Badge tone="blue">Admin only</Badge>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); }}
        className={`mt-3 rounded-2xl border-2 border-dashed p-5 text-center transition ${dragging ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-slate-50"}`}
      >
        <input ref={inputRef} id="admin-file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.tiff,.heic,.txt,.md,.csv" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        <p className="text-3xl" aria-hidden>{file ? (file.type.startsWith("image/") ? "🖼️" : file.type === "application/pdf" ? "📕" : "📄") : "📤"}</p>
        <p className="mt-2 font-semibold">{file ? file.name : "Drop a file here, or choose one"}</p>
        <p className="mt-1 text-xs text-slate-500">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · ${file.type || "unknown type"}` : "Your original file is preserved, never modified or executed."}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button variant={file ? "ghost" : "primary"} onClick={() => inputRef.current?.click()}>{file ? "Choose a different file" : "Choose File"}</Button>
          {file && <Button variant="ghost" onClick={() => { setFile(null); if (inputRef.current) inputRef.current.value = ""; }}>Remove</Button>}
        </div>
        {previewUrl && file?.type.startsWith("image/") && <img src={previewUrl} alt="Selected file preview" className="mx-auto mt-3 max-h-40 rounded-lg border border-slate-200 object-contain" />}
        {previewUrl && file?.type === "application/pdf" && <iframe src={previewUrl} title="PDF preview" className="mx-auto mt-3 h-48 w-full rounded-lg border border-slate-200" />}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Select label="Document type" value={kind} onChange={(v) => setKind(v as DocKind)} options={KINDS.map((k) => ({ value: k, label: k.replace(/-/g, " ") }))} />
        <Field label="Title" value={title} onChange={setTitle} placeholder="e.g. Class 10 Maths Textbook — Chapter 1" />
        <Field label="Academic year" value={academicYear} onChange={setAcademicYear} placeholder="2025-2026" />
        <Select label="Subject (optional)" value={subjectId} onChange={setSubjectId} options={[{ value: "", label: "— none —" }, ...SUBJECTS.map((s) => ({ value: s.id, label: s.name.en }))]} />
        <Field label="Chapter (optional)" value={chapter} onChange={setChapter} placeholder="e.g. Real Numbers" />
        <Select label="Language" value={language} onChange={setLanguage} options={LANGUAGES.map((l) => ({ value: l.id, label: l.label }))} />
        {isPaper && <Field label="Paper year" value={paperYear} onChange={setPaperYear} placeholder="e.g. 2024" />}
        {isPaper && <Field label="Exam name (optional)" value={examName} onChange={setExamName} placeholder="e.g. SSC Public Examination" />}
      </div>

      {localError && <Alert tone="error">{localError}</Alert>}

      {busy && (
        <div className="mt-4">
          <ProgressBar value={progress} label={progress >= 92 ? "Upload received — extracting text & building the index…" : "Uploading"} />
          <p className="mt-1 text-xs text-slate-500">Keep this tab open. Large PDFs can take a while; OCR images are slower.</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={upload} disabled={busy || !file}>{busy ? "Uploading…" : "Upload Document"}</Button>
        <p className="text-xs text-slate-500">Only after the server confirms storage + indexing do we show success.</p>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Library row                                                         */
/* ------------------------------------------------------------------ */

function DocRow({ doc, onChanged }: { doc: DocMeta; onChanged: (msg: string, err?: string) => void }) {
  const [busy, setBusy] = useState(false);
  const replaceRef = useRef<HTMLInputElement>(null);

  async function patch(p: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
      const d = await res.json();
      if (!res.ok) onChanged("", d.error ?? "Update failed."); else onChanged("Document updated.");
    } catch { onChanged("", "Network error."); } finally { setBusy(false); }
  }

  async function remove() {
    if (!confirm(`Delete “${doc.title}” and its stored original? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      const d = await res.json();
      if (!res.ok) onChanged("", d.error ?? "Delete failed."); else onChanged("Document deleted.");
    } catch { onChanged("", "Network error."); } finally { setBusy(false); }
  }

  async function reprocess() {
    setBusy(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) onChanged("", d.error ?? "Reprocess failed."); else onChanged(d.message ?? "Processed again.");
    } catch { onChanged("", "Network error."); } finally { setBusy(false); }
  }

  async function replace(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch(`/api/documents/${doc.id}`, { method: "PUT", body: fd });
      const d = await res.json();
      if (!res.ok) onChanged("", d.error ?? "Replace failed."); else onChanged(d.message ?? "Replaced.");
    } catch { onChanged("", "Network error."); } finally { setBusy(false); if (replaceRef.current) replaceRef.current.value = ""; }
  }

  const statusTone = doc.status === "processed" ? "green" : doc.status === "failed" ? "red" : "amber";
  return (
    <div className="rounded-xl border border-slate-200 p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">{doc.title}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {doc.academicYear} · {doc.subjectId ?? "no subject"} · {doc.originalName} · {(doc.sizeBytes / 1024).toFixed(0)} KB
            {doc.chapter ? ` · ${doc.chapter}` : ""}{doc.paperYear ? ` · paper ${doc.paperYear}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          <Badge>{doc.kind}</Badge>
          <Badge tone={statusTone}>{doc.status}</Badge>
          {doc.reviewedByAdmin ? <Badge tone="green">reviewed</Badge> : <Badge tone="amber">unreviewed</Badge>}
          <Badge tone="blue">{doc.chunkCount} chunks</Badge>
        </div>
      </div>

      {doc.extractionNote && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">⚠ {doc.extractionNote}</p>}

      <div className="mt-2 flex flex-wrap gap-2">
        {doc.hasFile && <a className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200" href={`/api/documents/${doc.id}/file`} target="_blank" rel="noreferrer">View</a>}
        {doc.hasFile && <a className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200" href={`/api/documents/${doc.id}/file?download=1`}>Download</a>}
        <button className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-50" disabled={busy} onClick={() => void reprocess()}>Reprocess</button>
        <button className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-50" disabled={busy} onClick={() => replaceRef.current?.click()}>Replace file</button>
        <input ref={replaceRef} type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg,.webp,.tiff,.heic,.txt,.md,.csv" onChange={(e) => void replace(e.target.files?.[0])} />
        {!doc.reviewedByAdmin && <button className="rounded-lg bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-200 disabled:opacity-50" disabled={busy} onClick={() => void patch({ reviewedByAdmin: true })}>Mark reviewed</button>}
        {doc.reviewedByAdmin && <button className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50" disabled={busy} onClick={() => void patch({ reviewedByAdmin: false })}>Needs review</button>}
        <button className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50" disabled={busy} onClick={() => void remove()}>Delete</button>
      </div>
      {busy && <p className="mt-2 text-xs text-slate-500">Working…</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small UI                                                            */
/* ------------------------------------------------------------------ */

function Stat({ label, value, hint, tone = "slate" }: { label: string; value: number; hint: string; tone?: "slate" | "green" | "amber" | "blue" }) {
  const color = { slate: "text-slate-900", green: "text-green-700", amber: "text-amber-700", blue: "text-brand-700" }[tone];
  return <Card><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className={`mt-1 text-3xl font-bold ${color}`}>{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></Card>;
}

function Alert({ tone, children, onClose }: { tone: "success" | "error" | "warning" | "info"; children: React.ReactNode; onClose?: () => void }) {
  const styles = {
    success: "border-green-200 bg-green-50 text-green-900",
    error: "border-red-200 bg-red-50 text-red-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-blue-200 bg-blue-50 text-blue-900",
  }[tone];
  return (
    <div className={`mt-3 flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${styles}`} role={tone === "error" ? "alert" : "status"}>
      <div>{children}</div>
      {onClose && <button onClick={onClose} aria-label="Dismiss" className="shrink-0 font-semibold">✕</button>}
    </div>
  );
}

function Field({ label, value, onChange, type = "text", placeholder, autoComplete }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; autoComplete?: string }) {
  return (
    <label className="block text-sm">
      <span className="block font-medium text-slate-700">{label}</span>
      <input type={type} value={value} placeholder={placeholder} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
    </label>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <label className="block text-sm">
      <span className="block font-medium text-slate-700">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
