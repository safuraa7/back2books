"use client";

import { useRef, useState } from "react";
import { Card, Button, Badge } from "@/components/ui";
import { useSettings } from "@/lib/settings";

const ACTIONS = [
  { id: "explain", label: "Explain this", mode: "simple" },
  { id: "solve", label: "Solve this question", mode: "solve" },
  { id: "simplify", label: "Simplify this paragraph", mode: "simple" },
  { id: "translate", label: "Translate this", mode: "translate" },
  { id: "notes", label: "Generate short notes", mode: "short-notes" },
  { id: "qa", label: "Create questions and answers", mode: "board" },
  { id: "quiz", label: "Create a quiz", mode: "test-understanding" },
  { id: "diagram", label: "Explain the diagram", mode: "explain-diagram" },
  { id: "formulas", label: "Extract formulas", mode: "simple" },
  { id: "chapter", label: "Identify the chapter", mode: "simple" },
  { id: "check", label: "Check my answer", mode: "check-answer" },
  { id: "memorise", label: "Help me memorise this", mode: "memorise" },
];

interface Doc { id: string; title: string; status: string; note?: string; }

export default function CameraPage() {
  const { settings, t } = useSettings();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [kind, setKind] = useState("notebook");
  const [originalText, setOriginalText] = useState<string>("");
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function startCamera() {
    try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); setStream(s); if (videoRef.current) videoRef.current.srcObject = s; }
    catch (e) { setMsg("Camera not available: " + (e as Error).message); }
  }
  function stopCamera() { stream?.getTracks().forEach((t) => t.stop()); setStream(null); }

  async function captureFrame() {
    const v = videoRef.current; const c = canvasRef.current; if (!v || !c) return;
    c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d")!.drawImage(v, 0, 0);
    const blob: Blob | null = await new Promise((res) => c.toBlob(res, "image/png"));
    if (blob) { const file = new File([blob], "capture.png", { type: "image/png" }); await upload(file); }
  }

  async function upload(file: File) {
    setBusy(true); setMsg(null);
    try {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      setOriginalUrl(URL.createObjectURL(file));
      const fd = new FormData(); fd.append("file", file); fd.append("kind", kind); fd.append("title", file.name); fd.append("language", settings.studyLang); fd.append("academicYear", "2025-2026");
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) { setMsg(data.error ?? "Upload failed"); return; }
      const d = data.document; setDocs((prev) => [{ id: d.id, title: d.title, status: d.status, note: data.note ?? d.extractionNote }, ...prev]);
      // fetch extracted text for display
      const full = await (await fetch(`/api/documents/${d.id}`)).json();
      setOriginalText(full.document?.extractedText ?? "");
      setMsg(data.note ?? "Uploaded & processed. Original kept accessible.");
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  }

  async function runAction(label: string, mode: string) {
    if (!originalText.trim()) { setMsg("No extracted text. Upload a clearer image, or type the text."); return; }
    // send extracted text to teacher
    setBusy(true);
    try {
      const res = await fetch("/api/teacher", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: `${label}:\n\n${originalText.slice(0, 3000)}`, mode: mode === "check-answer" ? "check-answer" : mode, lang: settings.teachingLang, answerCheck: mode === "check-answer" ? { studentAnswer: originalText, marks: 2 } : undefined }) });
      const data = await res.json();
      setMsg((data.answer ?? data.error ?? "").slice(0, 2000));
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">📷 {t("cameraUpload")}</h1><p className="mt-1 text-sm text-slate-600">Capture textbook pages, upload photos / handwritten notes / PDFs / previous papers / maths problems / diagrams / written answers. OCR + document processing. Original kept accessible.</p></header>

      <Card>
        <div className="flex flex-wrap gap-2">
          <Button onClick={startCamera}>📸 Start camera</Button>
          <Button variant="ghost" onClick={captureFrame} disabled={!stream}>Capture page</Button>
          <Button variant="ghost" onClick={stopCamera} disabled={!stream}>Stop</Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>📁 Upload file</Button>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className="rounded-lg border px-2 py-2 text-sm">
            {["notebook", "textbook", "workbook", "previous-paper", "handwritten", "diagram", "maths-problem", "answer", "pdf"].map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>
        <input ref={fileRef} type="file" accept="image/*,application/pdf,text/plain,.doc,.docx" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <video ref={videoRef} autoPlay playsInline muted className="mt-3 w-full max-w-md rounded-xl border" style={{ display: stream ? "block" : "none" }} />
        <canvas ref={canvasRef} className="hidden" />
        <p className="mt-2 text-xs text-slate-500">Validate types & sizes. If the image is unclear, you'll be asked for a clearer image. No uploaded content is executed.</p>
      </Card>

      {msg && <Card className="text-sm"><Badge tone="blue">Status</Badge><p className="mt-2 whitespace-pre-wrap">{msg}</p></Card>}

      {originalUrl && <Card><p className="font-semibold">Original uploaded material (kept accessible)</p>{originalUrl && <img src={originalUrl} alt="Uploaded original" className="mt-2 max-h-64 rounded-lg border" />}</Card>}

      {originalText && (
        <Card>
          <p className="font-semibold">Extracted text</p><pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap text-xs text-slate-600">{originalText.slice(0, 2000)}</pre>
          <div className="mt-3"><p className="text-sm font-semibold">Actions</p><div className="mt-2 grid gap-2 sm:grid-cols-3">{ACTIONS.map((a) => <Button key={a.id} variant="ghost" disabled={busy} onClick={() => runAction(a.label, a.mode)}>{a.label}</Button>)}</div></div>
          <p className="mt-2 text-xs text-slate-500">{t("aiEstimateDisclaimer")}</p>
        </Card>
      )}

      {docs.length > 0 && <Card><p className="font-semibold">Processed uploads</p><ul className="mt-1 space-y-1 text-sm">{docs.map((d) => <li key={d.id}><span className="font-medium">{d.title}</span> <Badge tone={d.status === "processed" ? "green" : "amber"}>{d.status}</Badge>{d.note && <span className="block text-xs text-amber-700">{d.note}</span>}</li>)}</ul></Card>}
    </div>
  );
}
