import { NextRequest, NextResponse } from "next/server";
import { getStore, newId, saveUpload } from "@/lib/store";
import { validateUpload, extractDocumentText, buildChunks, DOC_KINDS, safeStorageName } from "@/lib/docs";
import { rateLimit } from "@/lib/ratelimit";
import type { UploadedDocument, DocKind, Lang, SubjectCode, Board } from "@/lib/types";
import { ACADEMIC_YEAR_DEFAULT, BOARD_DEFAULT } from "@/lib/content";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const docs = await getStore().read<UploadedDocument>("documents");
  // strip huge extracted text from list view but keep metadata
  return NextResponse.json({ documents: docs.map((d) => ({ ...d, extractedText: undefined, chunks: [] })) });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "anon";
  if (!rateLimit("upload:" + ip, 30, 60_000).ok) return NextResponse.json({ error: "Rate limit" }, { status: 429 });

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 }); }

  const file = form.get("file");
  if (!file || typeof file === "string") return NextResponse.json({ error: "No file" }, { status: 400 });

  const name = (file.name || "upload").toString();
  const mimeType = (file.type || "application/octet-stream").toString();
  const buf = Buffer.from(await file.arrayBuffer());
  const v = validateUpload(name, mimeType, buf.length);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const kind = (form.get("kind")?.toString() || "other") as DocKind;
  if (!DOC_KINDS.includes(kind)) return NextResponse.json({ error: "Invalid document kind" }, { status: 400 });

  const id = newId("doc-");
  const academicYear = form.get("academicYear")?.toString() || ACADEMIC_YEAR_DEFAULT;
  const board = (form.get("board")?.toString() || BOARD_DEFAULT) as Board;
  const subjectId = (form.get("subjectId")?.toString() || undefined) as SubjectCode | undefined;
  const chapter = form.get("chapter")?.toString() || undefined;
  const language = (form.get("language")?.toString() || "en") as Lang | string;
  const title = form.get("title")?.toString() || name;
  const paperYear = form.get("paperYear")?.toString() || undefined;
  const examName = form.get("examName")?.toString() || undefined;
  const langs = (form.get("ocrLangs")?.toString() || "eng").split("+");

  // persist original (never executed)
  let storagePath: string | undefined;
  try { storagePath = await saveUpload(id, safeStorageName(name), buf); } catch { /* storage optional */ }

  // extract + chunk (never mix academic years; tag every chunk)
  const { text, note, pages } = await extractDocumentText({ name, mimeType, data: buf, langs });
  const chunks = buildChunks({ id, academicYear, chapter }, text, pages);
  const status = text.trim().length < 20 ? "needs-review" : "processed";

  const doc: UploadedDocument = {
    id, title, kind, academicYear, board, subjectId, chapter, language,
    originalName: name, mimeType, sizeBytes: buf.length, storagePath,
    status, extractionNote: note ?? (status === "needs-review" ? "Little text extracted; please verify or provide clearer source." : undefined),
    extractedText: text, chunks, paperYear, examName, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), reviewedByAdmin: false,
  };

  await getStore().insert<UploadedDocument>("documents", doc);
  return NextResponse.json({ document: { ...doc, extractedText: doc.extractedText?.slice(0, 500), chunks: [] }, note, extractedChars: text.length });
}

