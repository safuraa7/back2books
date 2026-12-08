import { NextRequest, NextResponse } from "next/server";
import { getStore, newId } from "@/lib/store";
import { validateUpload, extractDocumentText, buildChunks, DOC_KINDS, publicDocument } from "@/lib/docs";
import { persistFile, durableStorageConfigured } from "@/lib/storage";
import { requireAdmin } from "@/lib/admin-guard";
import { isCourseReadingKind } from "@/lib/course-source";
import { rateLimit } from "@/lib/ratelimit";
import { ACADEMIC_YEAR_DEFAULT, BOARD_DEFAULT, SUBJECTS } from "@/lib/content";
import { LANGS } from "@/lib/types";
import type { UploadedDocument, DocKind, Lang, SubjectCode, Board } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET() {
  const docs = await getStore().read<UploadedDocument>("documents");
  const sorted = [...docs].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return NextResponse.json({
    documents: sorted.map(publicDocument),
    storage: { durable: durableStorageConfigured() },
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  if (!rateLimit("upload:" + auth.user.id, 20, 60_000).ok) {
    return NextResponse.json({ error: "Too many uploads. Wait a minute and try again." }, { status: 429 });
  }

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 }); }

  const file = form.get("file");
  if (!file || typeof file === "string") return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });

  const name = (file.name || "upload").toString();
  const mimeType = (file.type || "application/octet-stream").toString();
  const buf = Buffer.from(await file.arrayBuffer());
  const v = validateUpload(name, mimeType, buf.length);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const kind = (form.get("kind")?.toString() || "other") as DocKind;
  if (!DOC_KINDS.includes(kind)) return NextResponse.json({ error: "Invalid document kind." }, { status: 400 });

  const academicYear = (form.get("academicYear")?.toString() || ACADEMIC_YEAR_DEFAULT).trim();
  if (!/^\d{4}-\d{4}$/.test(academicYear)) return NextResponse.json({ error: "Academic year must look like 2025-2026." }, { status: 400 });

  const subjectIdRaw = form.get("subjectId")?.toString() || undefined;
  if (subjectIdRaw && !SUBJECTS.some((s) => s.id === subjectIdRaw)) {
    return NextResponse.json({ error: "Unknown subject." }, { status: 400 });
  }
  const subjectId = subjectIdRaw as SubjectCode | undefined;
  const courseVisible = form.get("courseVisible")?.toString() !== "false";

  if (isCourseReadingKind(kind) && !subjectId) {
    return NextResponse.json({
      error: "Choose the subject for this textbook/workbook/syllabus so it can appear in that course.",
      code: "SUBJECT_REQUIRED",
    }, { status: 400 });
  }

  const languageRaw = form.get("language")?.toString() || "en";
  const language = (LANGS as string[]).includes(languageRaw) ? (languageRaw as Lang) : "en";

  const id = newId("doc-");
  const title = (form.get("title")?.toString() || name).trim().slice(0, 200);
  const chapter = form.get("chapter")?.toString().trim().slice(0, 160) || undefined;
  const paperYear = form.get("paperYear")?.toString().trim().slice(0, 20) || undefined;
  const examName = form.get("examName")?.toString().trim().slice(0, 160) || undefined;
  const langs = (form.get("ocrLangs")?.toString() || "eng").split("+").filter(Boolean).slice(0, 3);

  // 1) Persist the original first. If this fails we must NOT claim success.
  let stored;
  try {
    stored = await persistFile(id, name, buf, mimeType);
  } catch (e) {
    return NextResponse.json({
      error: (e as Error).message,
      code: "STORAGE_FAILED",
      hint: "Configure BLOB_READ_WRITE_TOKEN (Vercel Blob) or a writable DATA_DIR. Metadata also needs DATABASE_URL on Vercel.",
    }, { status: 500 });
  }

  // 2) Extract text + build page-aware chunks/embeddings.
  let text = ""; let note: string | undefined; let pages: string[] | undefined;
  try {
    const extracted = await extractDocumentText({ name, mimeType, data: buf, langs });
    text = extracted.text ?? ""; note = extracted.note; pages = extracted.pages;
  } catch (e) {
    note = "Text extraction failed: " + (e as Error).message;
  }

  const chunks = buildChunks({ id, academicYear, chapter }, text, pages);
  const status = text.trim().length < 40 ? "needs-review" : "processed";
  const extractionNote = note ?? (status === "needs-review"
    ? "Little or no text could be extracted. The file is stored, but AI cannot search it yet. Upload a text-based PDF, a clear image (OCR), or paste the text."
    : undefined);

  const doc: UploadedDocument = {
    id, title, kind, academicYear, board: BOARD_DEFAULT as Board, subjectId, chapter, language,
    originalName: name, mimeType, sizeBytes: buf.length,
    storagePath: stored.storagePath, storageUrl: stored.storageUrl,
    status, extractionNote,
    extractedText: text.slice(0, 500_000), chunks, paperYear, examName,
    uploadedBy: auth.user.id,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), reviewedByAdmin: false,
    courseVisible,
  };

  try {
    await getStore().insert<UploadedDocument>("documents", doc);
  } catch (e) {
    return NextResponse.json({
      error: "The file was stored but document metadata could not be saved: " + (e as Error).message,
      code: "METADATA_FAILED",
      hint: "On Vercel, set DATABASE_URL to a persistent PostgreSQL database.",
    }, { status: 500 });
  }

  await getStore().insert("admin-audit", {
    id: newId("audit-"), action: "document.upload", documentId: id,
    actorId: auth.user.id, actorEmail: auth.user.email, at: new Date().toISOString(),
    meta: { kind, academicYear, subjectId, chunks: chunks.length },
  });

  const subjectName = SUBJECTS.find((s) => s.id === subjectId)?.name.en;
  const courseNote = subjectId && courseVisible && status === "processed"
    ? ` It is now visible in the ${subjectName} course under “Official uploads”.`
    : subjectId && !courseVisible
      ? ` It is assigned to ${subjectName} but hidden from the course reader.`
      : "";

  return NextResponse.json({
    ok: true,
    document: publicDocument(doc),
    extractedChars: text.length,
    chunkCount: chunks.length,
    note: extractionNote,
    message: status === "processed"
      ? `Uploaded and indexed. ${chunks.length} searchable chunks are now available to the AI teacher.${courseNote}`
      : "File stored, but little text was extracted. Review it in the library.",
  });
}
