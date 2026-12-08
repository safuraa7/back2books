// Secure document processing. Validates file types & sizes, extracts text
// (PDF via pdfjs-dist, images via OCR provider/tesseract.js, plain text),
// chunks + indexes content, never executes uploaded content, never mixes
// academic years. Original uploaded material is preserved.

import { keywords, chunkText } from "./ai/retrieve";
import { embedText } from "./ai/embeddings";
import type { DocChunk, DocKind, UploadedDocument } from "./types";

export const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png", "image/jpeg", "image/jpg", "image/webp", "image/heic", "image/tiff",
  "text/plain", "text/markdown", "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const DOC_KINDS: DocKind[] = ["syllabus", "textbook", "workbook", "notebook", "previous-paper", "answer-key", "marking-scheme", "model-paper", "diagram", "other"];

/** Public metadata only: never expose server file paths, extracted text or vectors. */
export function publicDocument(d: UploadedDocument) {
  return {
    id: d.id, title: d.title, kind: d.kind, academicYear: d.academicYear, board: d.board,
    subjectId: d.subjectId, chapter: d.chapter, language: d.language,
    originalName: d.originalName, mimeType: d.mimeType, sizeBytes: d.sizeBytes,
    status: d.status, extractionNote: d.extractionNote,
    paperYear: d.paperYear, examName: d.examName,
    createdAt: d.createdAt, updatedAt: d.updatedAt, reviewedByAdmin: d.reviewedByAdmin,
    courseVisible: d.courseVisible !== false,
    chunkCount: d.chunks?.length ?? 0, hasFile: !!(d.storagePath || d.storageUrl),
  };
}

export interface ValidationResult { ok: boolean; error?: string; }

export function validateUpload(name: string, mimeType: string, sizeBytes: number): ValidationResult {
  if (!name || name.includes("..") || name.includes("/") || name.includes("\\")) return { ok: false, error: "Invalid filename." };
  if (sizeBytes <= 0) return { ok: false, error: "Empty file." };
  if (sizeBytes > MAX_UPLOAD_BYTES) return { ok: false, error: `File too large. Max ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` };
  const ext = name.toLowerCase().split(".").pop() ?? "";
  const allowedExt = new Set(["pdf", "png", "jpg", "jpeg", "webp", "heic", "tiff", "txt", "md", "csv", "doc", "docx"]);
  if (!allowedExt.has(ext)) return { ok: false, error: `File type .${ext} not allowed.` };
  if (mimeType && !ALLOWED_MIME.has(mimeType) && !mimeType.startsWith("image/")) return { ok: false, error: `MIME type ${mimeType} not allowed.` };
  return { ok: true };
}

// sanitize a filename for safe storage (never used to execute)
export function safeStorageName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200);
}

// ---------------- PDF text extraction ----------------
export async function extractPdfText(data: Uint8Array | Buffer): Promise<{ text: string; pages: string[]; note?: string }> {
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(data), useWorkerFetch: false });
    const doc = await loadingTask.promise;
    const pages: string[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const pageText = content.items.map((it: any) => ("str" in it ? it.str : "")).join(" ").replace(/\s+/g, " ").trim();
      pages.push(pageText);
    }
    const text = pages.join("\n\n");
    const note = text.trim().length < 20 ? "PDF has little extractable text; it may be scanned images. Consider OCR or upload clear page images." : undefined;
    return { text, pages, note };
  } catch (e) {
    return { text: "", pages: [], note: "Could not extract text from PDF (" + (e as Error).message + "). Try a clearer copy or upload page images." };
  }
}

// ---------------- OCR (image) ----------------
// Provider-agnostic OCR. Uses tesseract.js if available; honest fallback.
export async function ocrImage(data: Uint8Array | Buffer, langs: string[] = ["eng"]): Promise<{ text: string; confidence?: number; note?: string }> {
  // If a server OCR provider is configured, prefer it.
  const ocrUrl = process.env.OCR_PROVIDER_URL;
  if (ocrUrl) {
    try {
      const form = new FormData();
      form.append("file", new Blob([data as any]), "image");
      form.append("langs", langs.join("+"));
      const res = await fetch(ocrUrl, { method: "POST", body: form });
      if (res.ok) { const j = await res.json(); return { text: j.text ?? "", confidence: j.confidence, note: j.note }; }
    } catch { /* fall through to tesseract */ }
  }
  try {
    const { createWorker } = await import("tesseract.js");
    const langPath = process.env.TESSDATA_PATH; // local traineddata dir for offline use
    const worker = await createWorker(langs, 1, langPath ? { langPath } : undefined);
    const { data: result } = await worker.recognize(data as any);
    await worker.terminate();
    const text = (result.text ?? "").trim();
    const confidence = result.confidence;
    if (!text || (confidence !== undefined && confidence < 35)) {
      return { text, confidence, note: "Image unclear / low OCR confidence. Please upload a clearer image, or type the text." };
    }
    return { text, confidence };
  } catch (e) {
    return { text: "", note: "OCR engine unavailable (" + (e as Error).message + "). Please type the text, upload a clearer image, or upload a text-based PDF." };
  }
}

// ---------------- combined extraction ----------------
export async function extractDocumentText(opts: { name: string; mimeType: string; data: Buffer; langs?: string[] }): Promise<{ text: string; note?: string; pages?: string[] }> {
  const { name, mimeType, data } = opts;
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (mimeType === "application/pdf" || ext === "pdf") return extractPdfText(data);
  if (mimeType.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "heic", "tiff"].includes(ext)) {
    const r = await ocrImage(data, opts.langs ?? ["eng"]);
    return { text: r.text, note: r.note };
  }
  if (mimeType.startsWith("text/") || ["txt", "md", "csv"].includes(ext)) {
    return { text: data.toString("utf-8").replace(/^\uFEFF/, "") };
  }
  // DOC/DOCX: cannot reliably extract without a dedicated library; be honest.
  return { text: "", note: "Could not extract text from this file type automatically. Please upload a PDF, image, or plain text version." };
}

// ---------------- chunk + index ----------------
// Chunks keep the page they came from so AI answers can cite "p. N" honestly.
export function buildChunks(doc: Pick<UploadedDocument, "id" | "academicYear" | "chapter">, text: string, pages?: string[]): DocChunk[] {
  const chunks: DocChunk[] = [];
  const usablePages = pages?.map((p) => (p ?? "").trim()).filter(Boolean) ?? [];

  if (usablePages.length > 0) {
    usablePages.forEach((pageText, pageIndex) => {
      const raw = chunkText(pageText);
      raw.forEach((t, i) => {
        chunks.push({
          id: `${doc.id}-p${pageIndex + 1}-c${i}`,
          documentId: doc.id,
          text: t,
          academicYear: doc.academicYear,
          chapter: doc.chapter,
          keywords: keywords(t),
          embedding: embedText(t),
          page: String(pageIndex + 1),
        });
      });
    });
  } else {
    chunkText(text).forEach((t, i) => {
      chunks.push({
        id: `${doc.id}-c${i}`,
        documentId: doc.id,
        text: t,
        academicYear: doc.academicYear,
        chapter: doc.chapter,
        keywords: keywords(t),
        embedding: embedText(t),
      });
    });
  }
  return chunks;
}


