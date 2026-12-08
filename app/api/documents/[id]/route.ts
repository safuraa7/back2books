import { NextRequest, NextResponse } from "next/server";
import { getStore, newId } from "@/lib/store";
import { validateUpload, extractDocumentText, buildChunks, DOC_KINDS, publicDocument } from "@/lib/docs";
import { persistFile, readStoredFile, removeStoredFile } from "@/lib/storage";
import { requireAdmin } from "@/lib/admin-guard";
import { isCourseReadingKind } from "@/lib/course-source";
import { SUBJECTS } from "@/lib/content";
import { LANGS } from "@/lib/types";
import type { UploadedDocument, DocKind } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

async function audit(action: string, docId: string, actorId: string, actorEmail?: string, meta?: unknown) {
  try {
    await getStore().insert("admin-audit", {
      id: newId("audit-"), action, documentId: docId, actorId, actorEmail,
      at: new Date().toISOString(), meta,
    });
  } catch { /* audit must not break the action */ }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const docs = await getStore().read<UploadedDocument>("documents");
  const doc = docs.find((d) => d.id === id);
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  return NextResponse.json({ document: publicDocument(doc) }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const patch = await req.json().catch(() => ({}));
  const allowed: (keyof UploadedDocument)[] = ["title", "kind", "academicYear", "subjectId", "chapter", "language", "status", "reviewedByAdmin", "paperYear", "examName", "courseVisible"];
  const safe: Partial<UploadedDocument> = {};
  for (const k of allowed) if (k in patch) (safe as Record<string, unknown>)[k] = patch[k];

  if (safe.kind && !DOC_KINDS.includes(safe.kind as DocKind)) return NextResponse.json({ error: "Invalid kind." }, { status: 400 });
  if (safe.subjectId && !SUBJECTS.some((s) => s.id === safe.subjectId)) return NextResponse.json({ error: "Unknown subject." }, { status: 400 });
  if (safe.language && !(LANGS as string[]).includes(safe.language)) return NextResponse.json({ error: "Unknown language." }, { status: 400 });
  if (safe.academicYear && !/^\d{4}-\d{4}$/.test(safe.academicYear)) return NextResponse.json({ error: "Academic year must look like 2025-2026." }, { status: 400 });
  if (safe.status && !["uploaded", "processing", "processed", "needs-review", "failed"].includes(safe.status)) return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  if ("courseVisible" in safe && typeof safe.courseVisible !== "boolean") return NextResponse.json({ error: "courseVisible must be true or false." }, { status: 400 });

  // Empty strings from the edit form mean "remove this assignment".
  if ("subjectId" in patch) safe.subjectId = typeof patch.subjectId === "string" && patch.subjectId.trim() ? patch.subjectId.trim() as UploadedDocument["subjectId"] : undefined;
  if ("chapter" in patch) safe.chapter = typeof patch.chapter === "string" && patch.chapter.trim() ? patch.chapter.trim().slice(0, 160) : undefined;
  if ("title" in patch) {
    const title = typeof patch.title === "string" ? patch.title.trim().slice(0, 200) : "";
    if (!title) return NextResponse.json({ error: "Title cannot be empty." }, { status: 400 });
    safe.title = title;
  }

  const docs = await getStore().read<UploadedDocument>("documents");
  const existing = docs.find((d) => d.id === id);
  if (!existing) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  const next = { ...existing, ...safe };
  if (isCourseReadingKind(next.kind) && !next.subjectId) {
    return NextResponse.json({ error: "Choose a subject before marking this as textbook, workbook, syllabus or notebook material." }, { status: 400 });
  }

  safe.updatedAt = new Date().toISOString();
  const updated = await getStore().update<UploadedDocument>("documents", id, safe);
  if (!updated) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  await audit("document.update", id, auth.user.id, auth.user.email, { fields: Object.keys(safe) });
  return NextResponse.json({ document: publicDocument(updated) });
}

/** Replace the original file, re-extract text and re-index it. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const docs = await getStore().read<UploadedDocument>("documents");
  const doc = docs.find((d) => d.id === id);
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 }); }
  const file = form.get("file");
  if (!file || typeof file === "string") return NextResponse.json({ error: "Choose a replacement file." }, { status: 400 });

  const name = (file.name || "upload").toString();
  const mimeType = (file.type || "application/octet-stream").toString();
  const buf = Buffer.from(await file.arrayBuffer());
  const v = validateUpload(name, mimeType, buf.length);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  let stored;
  try { stored = await persistFile(id, name, buf, mimeType); }
  catch (e) { return NextResponse.json({ error: (e as Error).message, code: "STORAGE_FAILED" }, { status: 500 }); }

  const { text, note, pages } = await extractDocumentText({ name, mimeType, data: buf, langs: ["eng"] });
  const chunks = buildChunks({ id, academicYear: doc.academicYear, chapter: doc.chapter }, text, pages);
  const status = text.trim().length < 40 ? "needs-review" : "processed";

  const updated = await getStore().update<UploadedDocument>("documents", id, {
    originalName: name, mimeType, sizeBytes: buf.length,
    storagePath: stored.storagePath, storageUrl: stored.storageUrl,
    extractedText: text.slice(0, 500_000), chunks, status,
    extractionNote: note ?? (status === "needs-review" ? "Little text could be extracted; the replacement is stored but AI cannot search it yet." : undefined),
    reviewedByAdmin: false, updatedAt: new Date().toISOString(),
  });
  if (!updated) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  await removeStoredFile({ storagePath: doc.storagePath, storageUrl: doc.storageUrl });
  await audit("document.replace", id, auth.user.id, auth.user.email, { chunks: chunks.length });
  return NextResponse.json({ document: publicDocument(updated), chunkCount: chunks.length, message: "Replacement stored and re-indexed." });
}

/** Re-run extraction/indexing for a stored document (e.g. after OCR improvements). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const docs = await getStore().read<UploadedDocument>("documents");
  const doc = docs.find((d) => d.id === id);
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  const buf = await readStoredFile({ storagePath: doc.storagePath, storageUrl: doc.storageUrl });
  if (!buf) return NextResponse.json({ error: "The stored original file is missing. Upload it again." }, { status: 409 });

  const { text, note, pages } = await extractDocumentText({ name: doc.originalName, mimeType: doc.mimeType, data: buf, langs: ["eng"] });
  const chunks = buildChunks({ id, academicYear: doc.academicYear, chapter: doc.chapter }, text, pages);
  const status = text.trim().length < 40 ? "needs-review" : "processed";
  const updated = await getStore().update<UploadedDocument>("documents", id, {
    extractedText: text.slice(0, 500_000), chunks, status,
    extractionNote: note ?? (status === "needs-review" ? "Little text could be extracted; try a text-based PDF or clearer image." : undefined),
    updatedAt: new Date().toISOString(),
  });
  await audit("document.reprocess", id, auth.user.id, auth.user.email, { chunks: chunks.length });
  return NextResponse.json({ document: updated ? publicDocument(updated) : null, chunkCount: chunks.length, message: `Processed again. ${chunks.length} chunks indexed.` });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const docs = await getStore().read<UploadedDocument>("documents");
  const doc = docs.find((d) => d.id === id);
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  await removeStoredFile({ storagePath: doc.storagePath, storageUrl: doc.storageUrl });
  const removed = await getStore().remove("documents", id);
  await audit("document.delete", id, auth.user.id, auth.user.email, { title: doc.title });
  return NextResponse.json({ removed });
}
