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
  { id: "memorise", label: "Help me memorise this", mode: "memorise" },
];

interface Doc { id: string; title: string; status: string; note?: string; }

export default function CameraPage() {
  const { settings, t } = useSettings();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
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
      const fd = new FormData(); fd.append("file", file); fd.append("ocrLangs", "eng+tel+hin");
      const res = await fetch("/api/student-upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) { setMsg(data.error ?? "Upload failed"); return; }
      setOriginalText(data.text ?? "");
      setDocs((prev) => [{ id: "upload-" + Date.now(), title: file.name, status: data.chars >= 40 ? "processed" : "needs-review", note: data.note }, ...prev]);
      setMsg(data.note ?? "Read successfully. Your original stays on this device; nothing was added to the official library.");
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  }

  async function runAction(mode: string) {
    if (!originalText.trim()) { setMsg("No extracted text. Upload a clearer image, or type the text."); return; }
    setBusy(true);
    try {
      const excerpt = originalText.trim().replace(/\s+/g, " ").slice(0, 140);
      const res = await fetch("/api/teacher", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: excerpt, attachedText: originalText.slice(0, 8000), attachedName: docs[0]?.title, mode, lang: settings.teachingLang }) });
      const data = await res.json();
      setMsg((data.answer ?? data.error ?? "").slice(0, 2000));
    } catch (e) { setMsg("Could not reach the teacher: " + (e as Error).message); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl font-bold">📷 {t("cameraUpload")}</h1><p className="mt-1 text-sm text-slate-600">Capture or upload a textbook page, handwritten notes, a PDF, a maths problem or a diagram. Text is extracted on the server and sent to the teacher with your request. Your original is only previewed in this browser tab; it is not added to the official library.</p></header>

      <Card>
        <div className="flex flex-wrap gap-2">
          <Button onClick={startCamera}>📸 Start camera</Button>
          <Button variant="ghost" onClick={captureFrame} disabled={!stream}>Capture page</Button>
          <Button variant="ghost" onClick={stopCamera} disabled={!stream}>Stop</Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>📁 Upload file</Button>
        </div>
        <input ref={fileRef} type="file" accept="image/*,application/pdf,text/plain,.doc,.docx" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <video ref={videoRef} autoPlay playsInline muted className="mt-3 w-full max-w-md rounded-xl border" style={{ display: stream ? "block" : "none" }} />
        <canvas ref={canvasRef} className="hidden" />
        <p className="mt-2 text-xs text-slate-500">Validate types & sizes. If the image is unclear, you'll be asked for a clearer image. No uploaded content is executed.</p>
      </Card>

      {msg && <Card className="text-sm"><Badge tone="blue">Status</Badge><p className="mt-2 whitespace-pre-wrap">{msg}</p></Card>}

      {originalUrl && <Card><p className="font-semibold">Original preview (this browser tab only)</p>{originalUrl && <img src={originalUrl} alt="Uploaded original" className="mt-2 max-h-64 rounded-lg border" />}</Card>}

      {originalText && (
        <Card>
          <p className="font-semibold">Extracted text</p><pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap text-xs text-slate-600">{originalText.slice(0, 2000)}</pre>
          <div className="mt-3"><p className="text-sm font-semibold">Actions</p><div className="mt-2 grid gap-2 sm:grid-cols-3">{ACTIONS.map((a) => <Button key={a.id} variant="ghost" disabled={busy} onClick={() => runAction(a.mode)}>{a.label}</Button>)}</div></div>
          <p className="mt-2 text-xs text-slate-500">{t("aiEstimateDisclaimer")}</p>
        </Card>
      )}

      {docs.length > 0 && <Card><p className="font-semibold">Processed uploads</p><ul className="mt-1 space-y-1 text-sm">{docs.map((d) => <li key={d.id}><span className="font-medium">{d.title}</span> <Badge tone={d.status === "processed" ? "green" : "amber"}>{d.status}</Badge>{d.note && <span className="block text-xs text-amber-700">{d.note}</span>}</li>)}</ul></Card>}
    </div>
  );
}
